"""StepFree NYC API: subway accessibility and elevator reliability."""
from datetime import date

from fastapi import Depends, FastAPI, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.engine import Connection

from api import queries
from api.db import get_conn

ADA_LABELS = {0: "Not accessible", 1: "Fully accessible", 2: "Partially accessible"}

app = FastAPI(title="StepFree NYC", version="0.1.0")


class Station(BaseModel):
    stop_id: str
    complex_id: int
    name: str
    borough: str
    routes: str
    latitude: float
    longitude: float
    ada: int
    ada_label: str
    ada_notes: str | None
    elevator_uptime: float | None  # last 12 months, 0 to 1; None if no elevator data
    escalator_uptime: float | None  # same, for escalators


class RankedStation(BaseModel):
    complex_id: int
    name: str
    borough: str
    elevator_uptime: float
    unscheduled_outages: int
    entrapments: int
    elevators: int


class Ranking(BaseModel):
    period_start: date
    period_end: date
    stations: list[RankedStation]


class MonthPoint(BaseModel):
    month: date
    elevator_uptime: float
    unscheduled_outages: int
    entrapments: int


class BoroughSummary(BaseModel):
    borough: str
    total: int
    fully_accessible: int
    partially_accessible: int
    not_accessible: int
    percent_fully_accessible: float


class BoroughMonth(BaseModel):
    month: date
    borough: str
    availability: float


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/stations", response_model=list[Station])
def list_stations(conn: Connection = Depends(get_conn)):
    """Every subway stop with its accessibility and recent elevator and escalator uptime (for the map)."""
    elevators, _, _ = queries.uptime_by_complex(conn, equipment_type="Elevator")
    escalators, _, _ = queries.uptime_by_complex(conn, equipment_type="Escalator")
    return [
        Station(
            stop_id=s.stop_id, complex_id=s.complex_id, name=s.name, borough=s.borough,
            routes=s.routes or "", latitude=s.latitude, longitude=s.longitude,
            ada=s.ada, ada_label=ADA_LABELS.get(s.ada, "Unknown"), ada_notes=s.ada_notes,
            elevator_uptime=round(elevators[s.complex_id].uptime, 4) if s.complex_id in elevators else None,
            escalator_uptime=round(escalators[s.complex_id].uptime, 4) if s.complex_id in escalators else None,
        )
        for s in queries.all_stations(conn)
    ]


@app.get("/api/rankings/least-reliable", response_model=Ranking)
def least_reliable(
    limit: int = Query(10, ge=1, le=50),
    months: int = Query(12, ge=1, le=60),
    conn: Connection = Depends(get_conn),
):
    """Station complexes whose elevators worked the least, over the last `months` months."""
    uptime,start, end = queries.uptime_by_complex(conn, months)
    if end is None:
        raise HTTPException(status_code=404, detail="No elevator data loaded yet")

    names = {}
    for s in queries.all_stations(conn):
        names.setdefault(s.complex_id, s)  # first stop name per complex

    ranked = sorted(uptime.values(), key=lambda r: r.uptime)
    ranked = ranked[:limit]
    

    return Ranking(
        period_start=start,
        period_end=end,
        stations=[
            RankedStation(
                complex_id=r.complex_id, name=names[r.complex_id].name, borough=names[r.complex_id].borough,
                elevator_uptime=round(r.uptime, 4), unscheduled_outages=r.unscheduled_outages,
                entrapments=r.entrapments, elevators=r.machines,
            )
            for r in ranked
            if r.complex_id in names
        ],
    )


@app.get("/api/stations/{complex_id}/history", response_model=list[MonthPoint])
def station_history(complex_id: int, conn: Connection = Depends(get_conn)):
    """Month-by-month elevator uptime for one station complex (for its chart)."""
    rows = queries.complex_history(conn, complex_id)
    if not rows:
        raise HTTPException(status_code=404, detail="No elevator data for this station")
    return [
        MonthPoint(month=r.month, elevator_uptime=round(r.uptime, 4),
                   unscheduled_outages=r.unscheduled_outages, entrapments=r.entrapments)
        for r in rows
    ]


@app.get("/api/boroughs/summary", response_model=list[BoroughSummary])
def borough_summary(conn: Connection = Depends(get_conn)):
    """How many stops in each borough are fully, partially, or not accessible."""
    counts: dict[str, dict[int, int]] = {}
    for s in queries.all_stations(conn):
        counts.setdefault(s.borough, {0: 0, 1: 0, 2: 0})[s.ada] += 1
    result = []
    for borough, c in sorted(counts.items()):
        total = sum(c.values())
        result.append(BoroughSummary(
            borough=borough, total=total, fully_accessible=c[1], partially_accessible=c[2],
            not_accessible=c[0], percent_fully_accessible=round(c[1] / total, 4),
        ))
    return result


@app.get("/api/boroughs/trend", response_model=list[BoroughMonth])
def borough_trend(conn: Connection = Depends(get_conn)):
    """Monthly step-free platform availability by borough since 2018."""
    return [BoroughMonth(month=r.month, borough=r.borough, availability=r.availability)
            for r in queries.borough_trend(conn)]