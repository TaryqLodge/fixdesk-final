"""Export the unmodified assignment fixtures to the static prototype."""
import json
import pathlib
import sqlite3
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))
from seed import generate

db = sqlite3.connect(":memory:")
db.row_factory = sqlite3.Row
db.execute("PRAGMA foreign_keys=ON")
db.executescript((ROOT / "backend/schema.sql").read_text())
db.executescript(generate())
tables = ("residences", "rooms", "users", "categories", "requests", "status_history")
data = {table: [dict(row) for row in db.execute(f"SELECT * FROM {table} ORDER BY id")] for table in tables}
out = ROOT / "artifacts/fixdesk/src/seed-data.json"
out.write_text(json.dumps(data, separators=(",", ":")) + "\n")
print("Exported original fixtures:", {table: len(rows) for table, rows in data.items()})
db.close()
