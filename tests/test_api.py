"""API tests against a small in-memory database."""
from datetime import date

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool

from api.db import get_conn
from api.main import app
from api.queries import months_back
from etl.schema import borough_platform_monthly, equipment_monthly, metadata, stations


def station(stop_id, complex_id, name, borough, ada):
    return {"stop_id": stop_id, "station_id": complex_id, "complex_id": complex_id, "name": name,
            "borough": borough, "routes": "4", "latitude": 40.8, "longitude": -73.9, "ada": ada,
            "ada_notes": None, "in_cbd": False}


def elevator(complex_id, month, available, code="EL1", kind="Elevator", entrapments=0):
    return {"month": month, "complex_id": complex_id, "equipment_code": code, "equipment_type": kind,
            "total_outages": 2, "unscheduled_outages": 1, "entrapments": entrapments,
            "hours_available": available * 720, "hours_total": 720.0, "availability": available}


@pytest.fixture
def client():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    metadata.create_all(engine)
    with engine.begin() as conn:
        conn.execute(stations.insert(), [
            station("401", 1, "161 St-Yankee Stadium", "Bronx", 1),
            station("402", 2, "Times Sq-42 St", "Manhattan", 1),
            station("403", 3, "Astoria Blvd", "Queens", 0),
        ])
        conn.execute(equipment_monthly.insert(), [
            elevator(1, date(2025, 11, 1), 0.5, entrapments=1),
            elevator(1, date(2025, 12, 1), 0.6),
            elevator(2, date(2025, 12, 1), 0.9),
            elevator(2, date(2025, 12, 1), 0.2, code="ES1", kind="Escalator"),  # escalators don't count
            elevator(2, date(2020, 1, 1), 0.1),  # too old for the 12-month window
        ])
        conn.execute(borough_platform_monthly.insert(), [
            {"month": date(2018, 1, 1), "borough": "Bronx", "availability": 0.94, "platform_count": 26},
        ])

    def get_test_conn():
        with engine.connect() as conn:
            yield conn

    app.dependency_overrides[get_conn] = get_test_conn
    yield TestClient(app)
    app.dependency_overrides.clear()


def test_months_back_crosses_years():
    assert months_back(date(2025, 12, 1), 12) == date(2025, 1, 1)
    assert months_back(date(2025, 3, 1), 6) == date(2024, 10, 1)


def test_stations_include_accessibility_and_uptime(client):
    data = {s["name"]: s for s in client.get("/api/stations").json()}
    assert data["161 St-Yankee Stadium"]["ada_label"] == "Fully accessible"
    assert data["161 St-Yankee Stadium"]["elevator_uptime"] == 0.55  # average of 0.5 and 0.6
    assert data["Times Sq-42 St"]["elevator_uptime"] == 0.9  # escalator and 2020 data left out
    assert data["Astoria Blvd"]["elevator_uptime"] is None  # no elevators


def test_least_reliable_is_sorted_worst_first(client):
    body = client.get("/api/rankings/least-reliable").json()
    assert body["period_start"] == "2025-01-01" and body["period_end"] == "2025-12-01"
    assert [s["name"] for s in body["stations"]] == ["161 St-Yankee Stadium", "Times Sq-42 St"]
    assert body["stations"][0]["entrapments"] == 1


def test_least_reliable_respects_limit(client):
    body = client.get("/api/rankings/least-reliable", params={"limit": 1}).json()
    assert len(body["stations"]) == 1


def test_station_history(client):
    points = client.get("/api/stations/1/history").json()
    assert [p["month"] for p in points] == ["2025-11-01", "2025-12-01"]
    assert client.get("/api/stations/999/history").status_code == 404


def test_borough_summary(client):
    rows = {r["borough"]: r for r in client.get("/api/boroughs/summary").json()}
    assert rows["Queens"]["not_accessible"] == 1
    assert rows["Bronx"]["percent_fully_accessible"] == 1.0

def test_stations_keep_elevators_and_escalators_separate(client):
    by_name = {s["name"]: s for s in client.get("/api/stations").json()}
    times_sq = by_name["Times Sq-42 St"]
    assert times_sq["elevator_uptime"] == 0.9
    assert times_sq["escalator_uptime"] == 0.2
    assert by_name["161 St-Yankee Stadium"]["escalator_uptime"] is None  # no escalators there