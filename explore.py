from pathlib import Path 

import pandas as pd
import requests

DATASETS = {
    "stations": "https://data.ny.gov/api/v3/views/39hk-dx4f/export.csv?accessType=DOWNLOAD",
    "platform_availability": "https://data.ny.gov/api/v3/views/thh2-syn7/export.csv?accessType=DOWNLOAD",
    "elevator_availability": "https://data.ny.gov/api/v3/views/rc78-7x78/export.csv?accessType=DOWNLOAD",
}

Path("data").mkdir(exist_ok=True)

for name, url in DATASETS.items():
    path = Path("data") / f"{name}.csv"
    if not path.exists(): 
        print(f"Downloading {name}...")
        response = requests.get(url, timeout=60)
        response.raise_for_status()
        path.write_bytes(response.content)

    df = pd.read_csv(path)
    print(f"\n==== {name}: {len(df):,} rows ====")
    print(df.dtypes)
    print(df.head(3))
