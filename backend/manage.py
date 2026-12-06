"""Explicit DEVELOPMENT tooling. Never called by startup or publishing builds."""
import argparse
import hashlib
import json
import os
from datetime import datetime, timezone
from pathlib import Path

from .db import connection

ROOT = Path(__file__).resolve().parents[1]
MIGRATIONS = ROOT / "backend/migrations"
TABLES = ("residences", "rooms", "users", "categories", "requests", "status_history")
ORIGINAL_COLUMNS = "id,user_id,category_id,title,description,status,created_at"


def snapshot(db):
    rows = db.execute(f"SELECT {ORIGINAL_COLUMNS} FROM requests ORDER BY id").fetchall()
    serialized = json.dumps(rows, sort_keys=True, default=str, separators=(",", ":"))
    return {"count": len(rows), "sha256": hashlib.sha256(serialized.encode()).hexdigest()}


def counts(db):
    return {table: db.execute(f"SELECT count(*) AS n FROM {table}").fetchone()["n"] for table in TABLES}


def migrate(db, filename):
    exists = db.execute("SELECT 1 FROM schema_migrations WHERE version=%s", (filename,)).fetchone()
    if exists:
        return
    db.execute((MIGRATIONS / filename).read_text())
    db.execute("INSERT INTO schema_migrations(version) VALUES(%s)", (filename,))


def reset_sequences(db):
    for table in TABLES:  # fixed allowlist, not user input
        db.execute(f"SELECT setval(pg_get_serial_sequence('{table}','id'), (SELECT max(id) FROM {table}), true)")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["initial", "snapshot", "priority", "auth", "counts", "map-user"])
    parser.add_argument("--development", action="store_true", help="required confirmation; never targets production")
    parser.add_argument("--user-id", type=int)
    parser.add_argument("--subject", help="verified Replit subject; no password or token")
    args = parser.parse_args()
    if not args.development or os.environ.get("REPLIT_DEPLOYMENT") == "1":
        parser.error("This tool is development-only. Use Replit Publish for the production schema.")
    with connection() as db:
        db.execute("""CREATE TABLE IF NOT EXISTS schema_migrations(
                      version TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())""")
        if args.action == "initial":
            migrate(db, "001_initial.sql")
            seed = (ROOT / "backend/seed.sql").read_text().replace("BEGIN;", "").replace("COMMIT;", "")
            db.execute(seed)
            reset_sequences(db)
            print(json.dumps(counts(db)))
        elif args.action == "snapshot":
            if db.execute("SELECT 1 FROM schema_migrations WHERE version='002_priority.sql'").fetchone():
                parser.error("Priority migration already ran; cannot manufacture a before snapshot")
            before = snapshot(db)
            environment = os.environ.get("FIXDESK_EVIDENCE_ENVIRONMENT", "Replit development PostgreSQL")
            evidence = {"environment": environment,
                        "recorded_at": datetime.now(timezone.utc).isoformat(),
                        "before": before, "counts": counts(db),
                        "expectation": "Same count and original-column SHA256; all existing priorities normal; zero nulls"}
            path = ROOT / "docs/migration-evidence.json"
            path.write_text(json.dumps(evidence, indent=2) + "\n")
            # The written expectation and real snapshot exist before any migration DDL.
            (ROOT / "docs/schema.md").write_text(
                "# Schema and populated migration evidence\n\n"
                f"Database: {environment}. Original final-kit schema instructions are preserved in docs/final-kit/.\n\n"
                "## Recorded BEFORE migration 002\n\n"
                f"- Recorded UTC: {evidence['recorded_at']}\n"
                f"- Request count: {before['count']}\n- Original-column SHA256: `{before['sha256']}`\n"
                "- Hash input: ordered JSON of id, user_id, category_id, title, description, status, created_at; UTC.\n"
                "- Expectation: preserve request count and original-column hash; all existing requests gain normal priority; zero nulls.\n"
                "- Migration 002: NOT YET EXECUTED at this snapshot.\n\n"
                "## Relationships and deployment\n\n"
                "Initial migration creates six linked domain tables. A composite room/residence foreign key enforces room scope. "
                "Identity columns generate IDs above the preserved seed maximum. Auth subjects are unique opaque Replit subjects; verified new subjects receive student profiles and existing profiles are retained. "
                "Sessions, one-use OIDC state and events are PostgreSQL-backed. Category defaults are keyed by residence/category and affect new requests only.\n\n"
                "Development migration commands are explicit, never startup/build hooks. Replit Publish applies the development-to-production schema diff; "
                "do not run this development migration tool against production.\n"
            )
            print(json.dumps(evidence))
        elif args.action == "priority":
            evidence = json.loads((ROOT / "docs/migration-evidence.json").read_text())
            before = snapshot(db)
            if before != evidence["before"]:
                parser.error("Data changed since snapshot; record a fresh expectation before proceeding")
            migrate(db, "002_priority.sql")
            after = snapshot(db)
            priorities = db.execute("""SELECT count(*) FILTER(WHERE priority='normal') AS normal,
                                      count(*) FILTER(WHERE priority IS NULL) AS nulls FROM requests""").fetchone()
            if after != before or priorities != {"normal": before["count"], "nulls": 0}:
                raise RuntimeError("Migration verification failed; transaction will roll back")
            evidence.update(after=after, priorities=priorities, verified_at=datetime.now(timezone.utc).isoformat())
            # Commit DDL before claiming an applied migration in the evidence.
            db.commit()
            (ROOT / "docs/migration-evidence.json").write_text(json.dumps(evidence, indent=2) + "\n")
            with (ROOT / "docs/schema.md").open("a") as doc:
                doc.write(f"\n## Observed AFTER migration 002\n\n- UTC: {evidence['verified_at']}\n"
                          f"- Request count: {after['count']}\n- Original-column SHA256: `{after['sha256']}` (unchanged)\n"
                          f"- Normal: {priorities['normal']}; null: {priorities['nulls']}.\n"
                          "- No drop, reseed, or original-column update performed.\n")
            print(json.dumps(evidence))
        elif args.action == "auth":
            migrate(db, "003_identity_events.sql")
            migrate(db, "004_request_deletion_event.sql")
            print("Identity, session, event and request-deletion schema applied")
        elif args.action == "counts":
            print(json.dumps(counts(db)))
        elif args.action == "map-user":
            if not args.user_id or not args.subject:
                parser.error("Specify --user-id and the privately verified --subject")
            pending = db.execute("SELECT 1 FROM pending_identities WHERE auth_subject=%s", (args.subject,)).fetchone()
            if not pending:
                parser.error("Subject must first complete a verified login and appear in pending_identities")
            row = db.execute(
                "UPDATE users SET auth_subject=%s WHERE id=%s AND auth_subject IS NULL RETURNING id",
                (args.subject, args.user_id),
            ).fetchone()
            if not row:
                parser.error("User missing or already mapped; no change made")
            db.execute("DELETE FROM pending_identities WHERE auth_subject=%s", (args.subject,))
            print("Mapped verified identity. Log in again to start a scoped session.")


if __name__ == "__main__":
    main()
