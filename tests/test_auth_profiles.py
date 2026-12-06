"""Full server login flow with real signed JWTs and rollback-isolated PostgreSQL."""
import base64
import hashlib
import time
from pathlib import Path
from types import SimpleNamespace
from urllib.parse import parse_qs, urlparse

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa

from backend import auth


@pytest.mark.parametrize("advertised", ["https://provider.invalid/", "https://attacker.invalid/"])
def test_discovery_trailing_slash_preserves_exact_issuer_check(monkeypatch, advertised):
    monkeypatch.setattr(auth, "ISSUER", "https://provider.invalid/")
    urls = []
    def discovery(url, **kwargs):
        urls.append(url)
        return SimpleNamespace(raise_for_status=lambda: None, json=lambda: {"issuer": advertised})
    monkeypatch.setattr(auth.httpx, "get", discovery)
    auth.oidc_configuration.cache_clear()
    try:
        if advertised == auth.ISSUER:
            assert auth.oidc_configuration()["issuer"] == advertised
        else:
            with pytest.raises(ValueError):
                auth.oidc_configuration()
        assert urls == ["https://provider.invalid/.well-known/openid-configuration"]
    finally:
        auth.oidc_configuration.cache_clear()


@pytest.fixture
def sign_in(client, db, monkeypatch):
    private = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    monkeypatch.setenv("REPL_ID", "test-client")
    monkeypatch.setenv("PUBLIC_ORIGIN", "http://localhost")
    monkeypatch.setattr(auth, "oidc_configuration", lambda: {
        "authorization_endpoint": "https://provider.invalid/authorize",
        "token_endpoint": "https://provider.invalid/token",
    })
    monkeypatch.setattr(auth, "jwks_client", lambda: SimpleNamespace(
        get_signing_key_from_jwt=lambda token: SimpleNamespace(key=private.public_key()),
    ))

    def authenticate(subject, *, signing_key=None, **extra_claims):
        redirect = client.get("/api/login", follow_redirects=False)
        assert redirect.status_code == 302
        params = parse_qs(urlparse(redirect.headers["location"]).query)
        state, nonce = params["state"][0], params["nonce"][0]
        flow = db.execute("SELECT * FROM oidc_flows WHERE state_hash=%s", (auth.digest(state),)).fetchone()
        challenge = base64.urlsafe_b64encode(hashlib.sha256(flow["verifier"].encode()).digest()).rstrip(b"=").decode()
        assert params["code_challenge"] == [challenge]
        assert params["code_challenge_method"] == ["S256"]
        now = int(time.time())
        claims = dict(sub=subject, iss=auth.ISSUER, aud="test-client",
                      iat=now, exp=now + 600, nonce=nonce) | extra_claims
        token = jwt.encode(claims, signing_key or private, algorithm="PS256")
        monkeypatch.setattr(auth.httpx, "post", lambda url, **kwargs: SimpleNamespace(
            raise_for_status=lambda: None, json=lambda: {"id_token": token},
        ))
        result = client.get("/api/callback", params={"state": state, "code": "test-code"},
                            follow_redirects=False)
        if result.status_code == 303:
            me = client.get("/api/me")
            assert me.status_code == 200
            client.headers["X-CSRF-Token"] = me.json()["csrf_token"]
        return result
    return authenticate


def test_first_login_student_and_client_role_ignored(sign_in, client, db):
    assert sign_in("new-student", email="new@example.invalid", role="staff",
                   residence_id=2, room_id=999).status_code == 303
    me = client.get("/api/me").json()
    room = db.execute("SELECT residence_id FROM rooms WHERE id=%s", (me["room_id"],)).fetchone()
    assert me["role"] == "student" and me["email"] == "new@example.invalid"
    assert me["residence_id"] == room["residence_id"] == 1
    assert client.get("/api/requests").json() == []
    assert client.get("/api/analytics").status_code == 403
    cookies = str(client.cookies)
    assert "fixdesk_sid" in cookies
    assert db.execute("SELECT count(*) AS n FROM events WHERE user_id=%s AND name='login'",
                      (me["id"],)).fetchone()["n"] == 1


def test_returning_student_keeps_profile_requests_and_revokes_logout(sign_in, client, db):
    sign_in("returning-student", email="original@example.invalid")
    original = client.get("/api/me").json()
    created = client.post("/api/requests", json={"category_id": 1, "title": "Returning user",
                                               "description": "Keep this request"}).json()
    session = client.cookies.get("fixdesk_sid")
    assert client.post("/api/logout").status_code == 200
    assert client.get("/api/me").status_code == 401
    assert not db.execute("SELECT 1 FROM auth_sessions WHERE token_hash=%s", (auth.digest(session),)).fetchone()
    assert sign_in("returning-student", email="changed@example.invalid", role="staff").status_code == 303
    current = client.get("/api/me").json()
    for key in ("id", "email", "role", "residence_id", "room_id"):
        assert current[key] == original[key]
    assert client.get(f"/api/requests/{created['id']}").status_code == 200
    assert db.execute("SELECT count(*) AS n FROM users WHERE auth_subject='returning-student'").fetchone()["n"] == 1


def test_two_auto_provisioned_accounts_are_isolated(sign_in, client):
    sign_in("isolation-a", email="a@example.invalid")
    first = client.get("/api/me").json()
    response = client.post("/api/requests", json={"category_id": 1, "title": "Private A",
                                                "description": "Only A may read this"})
    assert response.status_code == 201
    request_id = response.json()["id"]
    assert client.post("/api/logout").status_code == 200
    sign_in("isolation-b", email="b@example.invalid")
    second = client.get("/api/me").json()
    assert second["id"] != first["id"]
    assert second["residence_id"] == first["residence_id"]
    assert client.get("/api/requests").json() == []
    assert client.get(f"/api/requests/{request_id}").status_code == 404
    assert client.patch(f"/api/requests/{request_id}/status", json={"status": "In progress"}).status_code == 404
    sign_in("isolation-a")
    assert client.get("/api/me").json()["id"] == first["id"]
    assert client.get(f"/api/requests/{request_id}").status_code == 200


@pytest.mark.parametrize("user_id", [1000, 1001, 1002, 2000, 2001])
def test_existing_assessment_profiles_unchanged(sign_in, client, db, user_id):
    before = db.execute("SELECT * FROM users WHERE id=%s", (user_id,)).fetchone()
    count = db.execute("SELECT count(*) AS n FROM users").fetchone()["n"]
    assert sign_in(before["auth_subject"], email="changed@example.invalid", role="student").status_code == 303
    assert db.execute("SELECT * FROM users WHERE id=%s", (user_id,)).fetchone() == before
    assert db.execute("SELECT count(*) AS n FROM users").fetchone()["n"] == count
    me = client.get("/api/me").json()
    assert me["id"] == user_id and me["role"] == before["role"]
    if before["role"] == "staff":
        rows = client.get("/api/requests").json()
        foreign = 20001 if before["residence_id"] == 1 else 10001
        assert rows and client.get(f"/api/requests/{foreign}").status_code == 404


def test_email_collision_does_not_take_over_seeded_account(sign_in, client, db):
    seeded = db.execute("SELECT * FROM users WHERE id=1000").fetchone()
    assert sign_in("different-subject", email=seeded["email"], role="staff").status_code == 303
    me = client.get("/api/me").json()
    assert me["id"] != seeded["id"] and me["role"] == "student"
    assert me["email"].endswith("@identity.fixdesk.invalid")
    assert db.execute("SELECT * FROM users WHERE id=1000").fetchone() == seeded


def test_previously_pending_identity_no_longer_requires_linking(sign_in, client, db):
    db.execute("INSERT INTO pending_identities(auth_subject) VALUES('previously-pending')")
    assert sign_in("previously-pending").status_code == 303
    assert client.get("/api/me").json()["role"] == "student"
    assert not db.execute("SELECT 1 FROM pending_identities WHERE auth_subject='previously-pending'").fetchone()


@pytest.mark.parametrize("invalid", ["signature", "issuer", "audience", "expiry", "nonce"])
def test_failed_identity_never_creates_profile(sign_in, client, db, invalid):
    before = db.execute("SELECT count(*) AS n FROM users").fetchone()["n"]
    changes = {
        "signature": {"signing_key": rsa.generate_private_key(public_exponent=65537, key_size=2048)},
        "issuer": {"iss": "https://attacker.invalid"},
        "audience": {"aud": "wrong-app"},
        "expiry": {"exp": int(time.time()) - 60},
        "nonce": {"nonce": "wrong-nonce"},
    }[invalid]
    assert sign_in("untrusted-new-user", **changes).status_code == 401
    assert client.get("/api/me").status_code == 401
    assert db.execute("SELECT count(*) AS n FROM users").fetchone()["n"] == before
    assert not db.execute("SELECT 1 FROM oidc_flows").fetchone()


def test_empty_installation_gets_demo_assignment(sign_in, client, db):
    root = Path(__file__).resolve().parents[1]
    db.execute("CREATE SCHEMA empty_installation")
    db.execute("SET LOCAL search_path TO empty_installation,public")
    for filename in ("001_initial.sql", "002_priority.sql", "003_identity_events.sql",
                     "004_request_deletion_event.sql"):
        db.execute((root / "backend/migrations" / filename).read_text())
    assert sign_in("first-ever-user").status_code == 303
    me = client.get("/api/me").json()
    assert me["role"] == "student"
    assert me["residence_name"] == "Demo Residence" and me["room_label"] == "Demo 101"
    assert client.get("/api/requests").json() == []
