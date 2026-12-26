"""Database Connection for the API"""

import os

from sqlalchemy import create_engine

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+psycopg://stepfree:stepfree@localhost:5434/stepfree")
engine = create_engine(DATABASE_URL)

def get_conn():
    """FastAPI dependency: one database connection per request"""
    with engine.connect() as conn:
        yield conn

        

