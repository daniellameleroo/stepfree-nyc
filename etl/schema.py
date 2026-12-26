"""Database tables for StepFree NYC, defined once and used by the ETL and the API."""
from sqlalchemy import (Boolean, Column, Date, Float, Integer, MetaData, String, Table, Text)

metadata = MetaData()

# One row per subway station (a "complex" like Times Sq can have several stations)
stations = Table(
    "stations", metadata,
    Column("stop_id", String(10), primary_key=True),  # GTFS Stop ID: unique for every row
    Column("station_id", Integer, nullable=False, index=True),
    Column("complex_id", Integer, nullable=False, index=True),
    Column("name", String(120), nullable=False),
    Column("borough", String(20), nullable=False),
    Column("routes", String(60)),
    Column("latitude", Float, nullable=False),
    Column("longitude", Float, nullable=False),
    Column("ada", Integer, nullable=False),  # 0 = not accessible, 1 = fully, 2 = partially
    Column("ada_notes", Text),
    Column("in_cbd", Boolean, nullable=False),  # Manhattan Central Business District
)

# One row per elevator or escalator per month
equipment_monthly = Table(
    "equipment_monthly", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("month", Date, nullable=False, index=True),
    Column("complex_id", Integer, nullable=False, index=True),
    Column("equipment_code", String(20), nullable=False),
    Column("equipment_type", String(20), nullable=False),  # Elevator or Escalator
    Column("total_outages", Integer, nullable=False),
    Column("unscheduled_outages", Integer, nullable=False),
    Column("entrapments", Integer, nullable=False),
    Column("hours_available", Float, nullable=False),
    Column("hours_total", Float, nullable=False),
    Column("availability", Float),  # hours_available / hours_total, from 0 to 1
)

# One row per borough per month: how often step-free platforms were usable
borough_platform_monthly = Table(
    "borough_platform_monthly", metadata,
    Column("month", Date, primary_key=True),
    Column("borough", String(20), primary_key=True),
    Column("availability", Float, nullable=False),
    Column("platform_count", Integer, nullable=False),
)