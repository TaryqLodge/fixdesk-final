import csv
import io
import json
import os
import time
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa

from backend import auth
from backend.manage import snapshot


def test_missing_invalid_expired_auth(client, db):
    assert client.get("/api/me").status_code == 401
    client.cookies.set("fixdesk_sid", "invalid")
    assert client.get("/api/requests").status_code == 401
    client.cookies.set("fixdesk_sid", "test-session-1001")
    db.execute("UPDATE auth_sessions SET expires_at=now()-interval '1 second'")
    assert client.get("/api/me").status_code == 401


def test_identity_signature_issuer_expiry_audience_nonce():
    private = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    now = int(time.time())
    claims = dict(sub="verified-sub", iss=auth.ISSUER, aud="test-client",
                  iat=now, exp=now + 60, nonce="expected")
    key_client = SimpleNamespace(get_signing_key_from_jwt=lambda token: SimpleNamespace(key=private.public_key()))
    with patch.dict(os.environ, REPL_ID="test-client"), patch.object(auth, "jwks_client", return_value=key_client):
        token = jwt.encode(claims, private, algorithm="RS256")
        assert auth.verify_identity(token, "expected")["sub"] == "verified-sub"
        for bad in (dict(aud="other"), dict(iss="https://attacker.invalid"), dict(exp=now-60), dict(nonce="wrong")):
            with pytest.raises((jwt.PyJWTError, ValueError)):
                auth.verify_identity(jwt.encode(claims | bad, private, algorithm="RS256"), "expected")
        wrong_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        with pytest.raises(jwt.InvalidSignatureError):
            auth.verify_identity(jwt.encode(claims, wrong_key, algorithm="RS256"), "expected")
        with pytest.raises(jwt.PyJWTError):
            auth.verify_identity("not-a-token", "expected")


def test_own_access_and_student_same_residence_isolation(login):
    c = login(1001)
    assert c.get("/api/me").json()["id"] == 1001
    rows = c.get("/api/requests").json()
    assert rows and all(row["user_id"] == 1001 for row in rows)
    assert c.get("/api/requests/10001").status_code == 200
    for rid in (10002, 20001):
        assert c.get(f"/api/requests/{rid}").status_code == 404
        assert c.patch(f"/api/requests/{rid}/status", json={"status": "In progress"}).status_code == 404


def test_request_crud_delete_is_owner_scoped_and_audited(login, db):
    student = login(1001)
    created = student.post("/api/requests", json={
        "title": "CRUD delete", "description": "Test only", "category_id": 1,
    })
    assert created.status_code == 201
    request_id = created.json()["id"]
    assert student.get(f"/api/requests/{request_id}").status_code == 200
    assert student.post("/api/events", json={
        "name": "request_detail_view", "request_id": request_id,
    }).status_code == 201
    assert student.delete("/api/requests/10002").status_code == 404
    assert login(1000).delete(f"/api/requests/{request_id}").status_code == 403
    assert login(1002).delete(f"/api/requests/{request_id}").status_code == 404
    student = login(1001)
    assert student.delete(f"/api/requests/{request_id}").status_code == 204
    assert student.get(f"/api/requests/{request_id}").status_code == 404
    assert all(row["id"] != request_id for row in student.get("/api/requests").json())
    assert db.execute("SELECT count(*) AS n FROM status_history WHERE request_id=%s",
                      (request_id,)).fetchone()["n"] == 0
    events = db.execute("SELECT name,request_id FROM events WHERE user_id=1001 ORDER BY id").fetchall()
    assert events[-2:] == [
        {"name": "request_detail_view", "request_id": None},
        {"name": "request_deleted", "request_id": None},
    ]
    assert login(1002).delete("/api/requests/10002").status_code == 409


def test_staff_cross_residence_list_detail_update(login):
    c = login(1000)
    rows = c.get("/api/requests").json()
    assert len(rows) == 50
    assert all(row["residence_id"] == 1 for row in rows)
    assert c.get("/api/requests/20001").status_code == 404
    assert c.patch("/api/requests/20001/status", json={"status": "In progress"}).status_code == 404
    c = login(2000)
    assert all(row["residence_id"] == 2 for row in c.get("/api/requests").json())
    assert c.get("/api/requests/10001").status_code == 404


def test_create_server_owned_fields_and_history(login, db):
    c = login(1001)
    result = c.post("/api/requests", json={"title": "  Broken tap  ", "description": "  Leaks  ", "category_id": 2})
    assert result.status_code == 201, result.text
    row = result.json()
    assert row["id"] > 20050  # Database sequence above synthetic fixture maximum.
    assert row["user_id"] == 1001 and row["room_label"] == "A-201"
    assert row["status"] == "Submitted" and row["title"] == "Broken tap"
    assert len(row["history"]) == 1 and row["history"][0]["old_status"] is None
    assert db.execute("SELECT count(*) AS n FROM events WHERE name='request_created'").fetchone()["n"] == 1
    assert login(1000).post("/api/requests", json={"title": "x", "description": "x", "category_id": 1}).status_code == 403


@pytest.mark.parametrize("change", [
    {"title": ""}, {"title": "   "}, {"title": "x"*81},
    {"description": ""}, {"description": "x"*501},
    {"category_id": 999}, {"category_id": "1"}, {"category_id": -1},
    {"user_id": 2001}, {"room_id": 2001}, {"status": "Resolved"},
])
def test_specific_invalid_create_fields(login, change):
    c = login(1001)
    response = c.post("/api/requests", json={"title": "tap", "description": "leak", "category_id": 1} | change)
    assert response.status_code == 422
    assert response.json()["detail"]


def test_workflow_next_stage_final_immutable_and_history(login):
    c = login(1000)
    assert c.patch("/api/requests/10001/status", json={"status": "Resolved"}).status_code == 409
    for status in ("In progress", "Resolved"):
        response = c.patch("/api/requests/10001/status", json={"status": status})
        assert response.status_code == 200, response.text
    row = c.get("/api/requests/10001").json()
    assert [h["new_status"] for h in row["history"]] == ["Submitted", "In progress", "Resolved"]
    for status in ("Submitted", "In progress", "Resolved"):
        assert c.patch("/api/requests/10001/status", json={"status": status}).status_code == 409
    assert len(c.get("/api/requests/10001").json()["history"]) == 3


def test_reverse_duplicate_student_forbidden(login):
    c = login(1000)
    for status in ("Submitted", "In progress"):
        assert c.patch("/api/requests/10002/status", json={"status": status}).status_code == 409
    assert login(1001).patch("/api/requests/10001/status", json={"status": "In progress"}).status_code == 403


def test_status_and_history_roll_back_together(login, db):
    c = login(1000)
    before = db.execute("SELECT count(*) AS n FROM status_history").fetchone()["n"]
    with patch("backend.main.record", side_effect=RuntimeError("injected transaction failure")):
        with pytest.raises(RuntimeError):
            c.patch("/api/requests/10001/status", json={"status": "In progress"})
    assert db.execute("SELECT status FROM requests WHERE id=10001").fetchone()["status"] == "Submitted"
    assert db.execute("SELECT count(*) AS n FROM status_history").fetchone()["n"] == before


def test_filters_late_flag_and_literal_search(login):
    c = login(1000)
    result = c.get("/api/requests", params={"q": "tap", "status": "In progress", "category_id": 2})
    assert result.status_code == 200
    assert result.json()
    assert all(row["category_id"] == 2 and row["status"] == "In progress" and row["late"] for row in result.json())
    assert c.get("/api/requests", params={"q": "%"}).json() == []
    assert c.get("/api/requests", params={"status": "Bogus"}).status_code == 422
    assert not c.get("/api/requests/10003").json()["late"]


def test_extras_residence_isolation_and_future_defaults(login):
    a = login(1000)
    assert a.get("/api/analytics").json() == dict(submitted=17, in_progress=17, resolved=16, total=50, mean_resolution_hours=48.0)
    assert a.patch("/api/settings/categories/2", json={"default_priority": "high"}).status_code == 200
    assert a.get("/api/requests/10002").json()["priority"] == "normal"
    b = login(2000)
    assert all(x["default_priority"] == "normal" for x in b.get("/api/settings/categories").json())
    assert b.patch("/api/settings/categories/999", json={"default_priority": "high"}).status_code == 404
    assert b.patch("/api/settings/categories/1", json={"default_priority": "urgent"}).status_code == 422
    created = login(1001).post("/api/requests", json={"title": "tap", "description": "leak", "category_id": 2}).json()
    assert created["priority"] == "high"
    created_b = login(2001).post("/api/requests", json={"title": "tap", "description": "leak", "category_id": 2}).json()
    assert created_b["priority"] == "normal"
    for path in ("/api/analytics", "/api/settings/categories", "/api/exports/open.csv"):
        assert login(1001).get(path).status_code == 403


def test_csv_scoped_open_and_formula_safe(login, db):
    db.execute("UPDATE requests SET title='=DANGEROUS()' WHERE id=10001")
    response = login(1000).get("/api/exports/open.csv")
    assert response.status_code == 200
    rows = list(csv.DictReader(io.StringIO(response.text)))
    assert len(rows) == 34
    assert all(int(row["id"]) < 20000 and row["status"] != "Resolved" for row in rows)
    assert rows[0]["title"] == "'=DANGEROUS()"


def test_postgresql_events_and_cross_account_ids(login, db):
    c = login(1001)
    assert c.post("/api/events", json={"name": "dashboard_view"}).status_code == 201
    assert c.post("/api/events", json={"name": "request_detail_view", "request_id": 10001}).status_code == 201
    for rid in (10002, 20001):
        assert c.post("/api/events", json={"name": "request_detail_view", "request_id": rid}).status_code == 404
    assert c.post("/api/events", json={"name": "role_changed"}).status_code == 422
    rows = db.execute("SELECT user_id,residence_id,name FROM events").fetchall()
    assert len(rows) == 2 and all(row["user_id"] == 1001 and row["residence_id"] == 1 for row in rows)


def test_csrf_and_session_logout(login):
    c = login(1001)
    c.headers["X-CSRF-Token"] = "wrong"
    assert c.post("/api/requests", json={"title": "tap", "description": "leak", "category_id": 1}).status_code == 403
    assert c.post("/api/logout").status_code == 403
    c.headers["X-CSRF-Token"] = "test-csrf"
    assert c.post("/api/logout", follow_redirects=False).status_code == 200
    assert c.get("/api/me").status_code == 401


def test_mapping_change_revokes_session(login, db):
    c = login(1001)
    assert c.get("/api/me").status_code == 200
    db.execute("UPDATE users SET auth_subject='different-verified-person' WHERE id=1001")
    assert c.get("/api/me").status_code == 401


def test_public_health_docs_private_categories(client):
    assert client.get("/api/health").status_code == 200
    assert client.get("/docs").status_code == 200
    assert client.get("/api/categories").status_code == 401
    assert client.get("/api/analytics").status_code == 401


def test_real_populated_migration_evidence(db):
    root = Path(__file__).resolve().parents[1]
    evidence = json.loads((root / "docs/migration-evidence.json").read_text())
    assert evidence["before"] == evidence["after"]
    assert evidence["before"]["count"] == 100
    assert evidence["priorities"] == {"normal": 100, "nulls": 0}
    assert snapshot(db)["count"] == 100
    assert db.execute("SELECT count(*) AS n FROM requests WHERE priority IS NULL").fetchone()["n"] == 0


def test_actual_migration_preserves_populated_rows(db):
    root = Path(__file__).resolve().parents[1]
    # A second isolated schema inside the same rollback fixture exercises DDL,
    # not just the JSON evidence. Nothing touches the public application schema.
    db.execute("CREATE SCHEMA migration_verification")
    db.execute("SET LOCAL search_path TO migration_verification,public")
    db.execute((root / "backend/migrations/001_initial.sql").read_text())
    db.execute((root / "backend/seed.sql").read_text().replace("BEGIN;", "").replace("COMMIT;", ""))
    before = snapshot(db)
    db.execute((root / "backend/migrations/002_priority.sql").read_text())
    assert snapshot(db) == before
    assert db.execute("SELECT count(*) AS n FROM requests WHERE priority='normal'").fetchone()["n"] == 100
    assert db.execute("SELECT count(*) AS n FROM requests WHERE priority IS NULL").fetchone()["n"] == 0


def test_verified_new_identity_provisioned_and_state_consumed(client, db):
    private = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    now = int(time.time())
    claims = dict(sub="unprovisioned-sub", iss=auth.ISSUER, aud="test-client",
                  iat=now, exp=now+60, nonce="expected")
    token = jwt.encode(claims, private, algorithm="PS256")
    state = "one-use-state"
    db.execute(
        """INSERT INTO oidc_flows VALUES(%s,'expected','verifier','https://example.invalid/api/callback',
           now()+interval '1 minute')""", (auth.digest(state),),
    )
    client.cookies.set("fixdesk_oidc", state)
    key_client = SimpleNamespace(get_signing_key_from_jwt=lambda value: SimpleNamespace(key=private.public_key()))
    response = SimpleNamespace(raise_for_status=lambda: None, json=lambda: {"id_token": token})
    with patch.dict(os.environ, REPL_ID="test-client", PUBLIC_ORIGIN="http://localhost"), \
         patch.object(auth, "jwks_client", return_value=key_client), \
         patch.object(auth, "oidc_configuration", return_value={"token_endpoint": "https://provider.invalid/token"}), \
         patch.object(auth.httpx, "post", return_value=response):
        result = client.get("/api/callback", params={"state": state, "code": "one-use-code"}, follow_redirects=False)
        assert result.status_code == 303
        assert result.headers["location"] == "/"
        assert db.execute("SELECT count(*) AS n FROM pending_identities").fetchone()["n"] == 0
        user = db.execute("SELECT * FROM users WHERE auth_subject=%s", (claims["sub"],)).fetchone()
        assert user["role"] == "student" and user["room_id"] is not None
        assert db.execute("SELECT count(*) AS n FROM oidc_flows").fetchone()["n"] == 0
        # Browser-bound state must also match; a second callback cannot replay it.
        assert client.get("/api/callback", params={"state": state, "code": "again"}).status_code == 400
    assert client.get("/api/me").json()["id"] == user["id"]
