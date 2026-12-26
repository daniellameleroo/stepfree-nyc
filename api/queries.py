"""SQL queries for the API, written with SQLAlchemy so they work on PostgreSQL and SQLite."""

from datetime import date

from sqlalchemy import func, select
from sqlalchemy.engine import Connection

from etl.schema import borough_platform_monthly, equipment_monthly, stations

def latest_month(conn: Connection) -> date | None:
    """The newest month in the elevator data (the MTA publishes with a delay)"""
    return conn.execute(select(func.max(equipment_monthly.c.month))).scalar()

def months_back(month: date, n: int) -> date:
    """The first day of the month n-1 months before 'month' (n=12 gives a 12 month windown)"""
    total = month.year * 12 + (month.month -1) - (n -1)
    return date(total // 12, total % 12 + 1, 1)

def uptime_by_complex(conn: Connection, months: int = 12, equipment_type: str = "Elevator"):
    """Average availability per station complex over the last `months` months, for one equipment type."""
    end = latest_month(conn)
    if end is None:
        return {}, None, None
    start = months_back(end, months)
    rows = conn.execute(
        select(
            equipment_monthly.c.complex_id,
            func.avg(equipment_monthly.c.availability).label("uptime"),
            func.sum(equipment_monthly.c.unscheduled_outages).label("unscheduled_outages"),
            func.sum(equipment_monthly.c.entrapments).label("entrapments"),
            func.count(func.distinct(equipment_monthly.c.equipment_code)).label("machines"),
        )
        .where(
            equipment_monthly.c.equipment_type == equipment_type,
            equipment_monthly.c.month.between(start,end),
            equipment_monthly.c.availability.is_not(None),
        )
        .group_by(equipment_monthly.c.complex_id)

    ).all()
    return {r.complex_id: r for r in rows}, start, end

def all_stations(conn: Connection):
    return conn.execute(select(stations).order_by(stations.c.name)).all()

def complex_history(conn: Connection, complex_id: int):
    """Month-by-month elevator availability for one station complex."""
    return conn.execute(
        select(
            equipment_monthly.c.month,
            func.avg(equipment_monthly.c.availability).label("uptime"),
            func.sum(equipment_monthly.c.unscheduled_outages).label("unscheduled_outages"),
            func.sum(equipment_monthly.c.entrapments).label("entrapments"),
        )
        .where(
            equipment_monthly.c.complex_id == complex_id,
            equipment_monthly.c.equipment_type == "Elevator",
            equipment_monthly.c.availability.is_not(None),
        )
        .group_by(equipment_monthly.c.month)
        .order_by(equipment_monthly.c.month)
    ).all()

def borough_trend(conn: Connection):
    return conn.execute(
        select(borough_platform_monthly).order_by(borough_platform_monthly.c.month, borough_platform_monthly.c.borough)
    ).all()