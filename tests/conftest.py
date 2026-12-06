"""Real PostgreSQL, isolated schema per test, all changes rolled back.

No test ever provisions an application identity or modifies seeded public rows.
"""
import os
import uuid
from pathlib import Path

import psycopg
import pytest
from fastapi.testclient import TestClient
from psycopg import sql
from psycopg.rows import dict_row

from backend.auth import digest
from backend.db import get_db
from backend.main import app

ROOT = Path(__file__).resolve().parents[1]


@pytest.fixture
def db():
    # Never allow an accidental production run.
    if os.environ.get("REPLIT_DEPLOYMENT") == "1":
        pytest.fail("Tests are development/local only")
    with psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row) as conn:
        name = "test_" + uuid.uuid4().hex
        conn.execute(sql.SQL("CREATE SCHEMA {}").format(sql.Identifier(name)))
        conn.execute(sql.SQL("SET LOCAL search_path TO {},public").format(sql.Identifier(name)))
        conn.execute("SET LOCAL TIME ZONE 'UTC'")
        conn.execute((ROOT / "backend/migrations/001_initial.sql").read_text())
        conn.execute((ROOT / "backend/seed.sql").read_text().replace("BEGIN;", "").replace("COMMIT;", ""))
        for migration in ("002_priority.sql", "003_identity_events.sql", "004_request_deletion_event.sql"):
            conn.execute((ROOT / "backend/migrations" / migration).read_text())
        for table in ("residences", "rooms", "users", "categories", "requests", "status_history"):
            conn.execute(f"SELECT setval(pg_get_serial_sequence('{table}','id'),(SELECT max(id) FROM {table}),true)")
        for user_id in (1000, 1001, 1002, 2000, 2001):
            subject, sid = f"test-subject-{user_id}", f"test-session-{user_id}"
            conn.execute("UPDATE users SET auth_subject=%s WHERE id=%s", (subject, user_id))
            conn.execute(
                """INSERT INTO auth_sessions VALUES(%s,%s,%s,'test-csrf',now()+interval '1 hour')""",
                (digest(sid), user_id, subject),
            )
        try:
            yield conn
        finally:
            conn.rollback()  # Removes isolated schema, sessions and all test writes.


@pytest.fixture
def client(db):
    def transaction():
        with db.transaction():  # Per-request savepoint lets us assert atomic failure rollback.
            yield db
    app.dependency_overrides[get_db] = transaction
    with TestClient(app) as http:
        http.headers["X-CSRF-Token"] = "test-csrf"
        yield http
    app.dependency_overrides.clear()


@pytest.fixture
def login(client):
    def authenticate(user_id):
        client.cookies.set("fixdesk_sid", f"test-session-{user_id}")
        return client
    return authenticate
