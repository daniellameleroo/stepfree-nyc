"""ETL tests: run the cleaning steps on small sample data and load into a throwaway SQLite database."""
from datetime import date

import pandas as pd
import pytest
from sqlalchemy import create_engine, select

from etl import load as etl
from etl.schema import equipment_monthly, stations


@pytest.fixture
def sample_dir(tmp_path, monkeypatch):
    pd.DataFrame([
        {"GTFS Stop ID": "R01", "Station ID": 1, "Complex ID": 1, "Stop Name": " Astoria-Ditmars Blvd ",
         "Borough": "Q", "CBD": False, "Daytime Routes": "N W", "GTFS Latitude": 40.775,
         "GTFS Longitude": -73.912, "ADA": 0, "ADA Notes": None},
        {"GTFS Stop ID": "A27", "Station ID": 2, "Complex ID": 611, "Stop Name": "Times Sq-42 St",
         "Borough": "M", "CBD": True, "Daytime Routes": "A C E", "GTFS Latitude": 40.757,
         "GTFS Longitude": -73.989, "ADA": 2, "ADA Notes": "Downtown only"},
    ]).to_csv(tmp_path / "stations.csv", index=False)
    base = {"Borough": "Manhattan", "Equipment Type": "Elevator", "Total Outages": 3, "Scheduled Outages": 1,
            "Unscheduled Outages": 2, "Entrapments": 0, "Station Complex MRN": 611}
    pd.DataFrame([
        dict(base, Month="12/01/2025", **{"Equipment Code": "EL1", "24-Hour Hours Available": 372.0, "24-Hour Total Hours": 744.0}),
        dict(base, Month="12/01/2025", **{"Equipment Code": "EL2", "24-Hour Hours Available": 0.0, "24-Hour Total Hours": 0.0}),
    ]).to_csv(tmp_path / "elevator_availability.csv", index=False)
    pd.DataFrame([
        {"month": "2018-01-01", "borough": "Bronx", "availability": 0.94, "platform_count": 26},
    ]).to_csv(tmp_path / "platform_availability.csv", index=False)
    monkeypatch.setattr(etl, "DATA_DIR", tmp_path)
    return tmp_path


def test_station_borough_codes_become_names(sample_dir):
    df = etl.clean_stations(pd.read_csv(sample_dir / "stations.csv"))
    assert list(df["borough"]) == ["Queens", "Manhattan"]
    assert df.loc[0, "name"] == "Astoria-Ditmars Blvd"  # extra spaces removed


def test_unknown_borough_code_is_an_error(sample_dir):
    raw = pd.read_csv(sample_dir / "stations.csv")
    raw.loc[0, "Borough"] = "XX"
    with pytest.raises(ValueError, match="XX"):
        etl.clean_stations(raw)


def test_availability_is_hours_available_over_total():
    result = etl.compute_availability(pd.Series([372.0, 744.0]), pd.Series([744.0, 744.0]))
    assert list(result) == [0.5, 1.0]


def test_availability_is_missing_when_machine_was_not_in_service():
    result = etl.compute_availability(pd.Series([0.0]), pd.Series([0.0]))
    assert result.isna().all()


def test_months_become_real_dates(sample_dir):
    df = etl.clean_equipment(pd.read_csv(sample_dir / "elevator_availability.csv"))
    assert df.loc[0, "month"] == date(2025, 12, 1)


def test_load_fills_the_database_and_can_run_twice(sample_dir):
    engine = create_engine("sqlite://")
    etl.load(engine)
    counts = etl.load(engine)  # running again replaces, never duplicates
    assert counts == {"stations": 2, "equipment_monthly": 2, "borough_platform_monthly": 1}
    with engine.connect() as conn:
        assert conn.execute(select(stations.c.name)).scalars().all() == ["Astoria-Ditmars Blvd", "Times Sq-42 St"]
        avail = conn.execute(select(equipment_monthly.c.availability).order_by(equipment_monthly.c.equipment_code)).scalars().all()
        assert avail == [0.5, None]


def test_missing_ada_notes_become_none(sample_dir):
    df = etl.clean_stations(pd.read_csv(sample_dir / "stations.csv"))
    assert df.loc[0, "ada_notes"] is None
    assert df.loc[1, "ada_notes"] == "Downtown only"


def test_a_station_with_two_stops_loads_without_errors(sample_dir):
    """The real MTA data has stations listed once per stop (same Station ID, different Stop ID)."""
    raw = pd.read_csv(sample_dir / "stations.csv")
    extra = raw.iloc[[1]].assign(**{"GTFS Stop ID": "R16"})
    pd.concat([raw, extra]).to_csv(sample_dir / "stations.csv", index=False)
    counts = etl.load(create_engine("sqlite://"))
    assert counts["stations"] == 3