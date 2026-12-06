"""Small, explicit PostgreSQL transaction boundary; never log connection strings."""
import os
from contextlib import contextmanager

import psycopg
from fastapi import Depends
from psycopg.rows import dict_row


@contextmanager
def connection():
    with psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row) as conn:
        conn.execute("SET TIME ZONE 'UTC'")
        yield conn


def get_db():
    with connection() as conn:
        yield conn


# Commit/rollback before FastAPI sends the response, not after success is visible.
database = Depends(get_db, scope="function")
