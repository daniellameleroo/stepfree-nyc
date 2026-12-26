import os
from pathlib import Path

import pandas as pd
import requests
from sqlalchemy import Engine, create_engine, delete

from etl.schema import borough_platform_monthly, equipment_monthly, metadata, stations

DATA_DIR = Path(__file__).parent.parent / "data"

SOURCES = {
    "stations": "https://data.ny.gov/api/v3/views/39hk-dx4f/export.csv?accessType=DOWNLOAD",
    "platform_availability": "https://data.ny.gov/api/v3/views/thh2-syn7/export.csv?accessType=DOWNLOAD",
    "elevator_availability": "https://data.ny.gov/api/v3/views/rc78-7x78/export.csv?accessType=DOWNLOAD",
}

BOROUGHS = { "M": "Manhattan", "Bk": "Brooklyn", "Bx": "Bronx", "Q": "Queens", "SI": "Staten Island"}

def download(refresh: bool = False) -> None:
    """Save each dataset as a CSV in data/. Skips files we already have unless refresh=True"""

    DATA_DIR.mkdir(exist_ok=True)
    for name, url in SOURCES.items():
        path = DATA_DIR / f"{name}.csv"
        if path.exists() and not refresh: 
            continue
        print(f"Downloading {name}...")
        response = requests.get(url, timeout=120)
        response.raise_for_status()
        path.write_bytes(response.content)

def clean_stations(raw: pd.DataFrame) -> pd.DataFrame:
    df = pd.DataFrame({
        "stop_id": raw["GTFS Stop ID"].astype(str).str.strip(),
        "station_id": raw["Station ID"].astype(int),
        "complex_id": raw["Complex ID"].astype(int),
        "name":raw["Stop Name"].str.strip(),
        "borough": raw["Borough"].map(BOROUGHS),
        "routes": raw["Daytime Routes"].fillna("").str.strip(),
        "latitude": raw["GTFS Latitude"].astype(float),
        "longitude": raw["GTFS Longitude"].astype(float),
        "ada": raw["ADA"].astype(int),
        "ada_notes": raw["ADA Notes"].astype(object).where(raw["ADA Notes"].notna(), None),
        "in_cbd": raw["CBD"].astype(bool),
        

    })

    missing = df["borough"].isna()
    if missing.any():
        raise ValueError(f"Unknown borough codes: {sorted(raw.loc[missing, 'Borough'].unique())}")
    return df


def compute_availability(hours_available: pd.Series, hours_total: pd.Series) -> pd.Series:
    """Share of the month a machine was working, from 0 to 1."""
    return (hours_available / hours_total).where(hours_total > 0)

def clean_equipment(raw: pd.DataFrame) -> pd.DataFrame:
    df = pd.DataFrame({
        "month": pd.to_datetime(raw["Month"], format="%m/%d/%Y").dt.date,
        "complex_id": raw["Station Complex MRN"].astype(int),
        "equipment_code": raw["Equipment Code"].str.strip(),
        "equipment_type": raw["Equipment Type"].str.strip(),
        "total_outages": raw["Total Outages"].astype(int),
        "unscheduled_outages": raw["Unscheduled Outages"].astype(int),
        "entrapments": raw["Entrapments"].astype(int),
        "hours_available": raw["24-Hour Hours Available"].fillna(0.0),
        "hours_total": raw["24-Hour Total Hours"].fillna(0.0),
    })

    df["availability"] = compute_availability(df["hours_available"], df["hours_total"])
    df["availability"] = df["availability"].astype(object).where(df["availability"].notna(), None)
    return df

def clean_platforms(raw: pd.DataFrame) -> pd.DataFrame:
    return pd.DataFrame({
        "month": pd.to_datetime(raw["month"]).dt.date,
        "borough": raw["borough"].str.strip(),
        "availability": raw["availability"].astype(float),
        "platform_count": raw["platform_count"].astype(int),
    })

def load(engine:Engine) -> dict[str, int]:
    """Clean the CSVs in data/ and replace database tables. Return row counts"""
    metadata.create_all(engine)
    cleaned = {
        stations: clean_stations(pd.read_csv(DATA_DIR / "stations.csv")),
        equipment_monthly: clean_equipment(pd.read_csv(DATA_DIR / "elevator_availability.csv")),
        borough_platform_monthly: clean_platforms(pd.read_csv(DATA_DIR / "platform_availability.csv")),
    }

    with engine.begin() as conn:
        for table, df in cleaned.items():
            conn.execute(delete(table))
            conn.execute(table.insert(), df.to_dict(orient="records"))
    return {table.name: len(df) for table, df in cleaned.items()}


if __name__ == "__main__":
    download()
    db_url = os.getenv("DATABASE_URL", "postgresql+psycopg://stepfree:stepfree@localhost:5434/stepfree")
    counts = load(create_engine(db_url))
    for name, count in counts.items():
        print(f"{name}: {count:,} rows")