"""Export FastAPI's real contract and regenerate the workspace clients.

The legacy health endpoint/schema is retained for the preserved Express source;
the running API is FastAPI, not Express. This script never connects to the DB.
"""
import json
import subprocess
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from backend.main import app

spec = app.openapi()
spec["info"]["title"] = "Api"
spec["paths"] = {path.removeprefix("/api"): value for path, value in spec["paths"].items()}
spec["servers"] = [{"url": "/api"}]
spec["components"]["schemas"]["HealthStatus"] = {
    "type": "object", "properties": {"status": {"type": "string"}}, "required": ["status"]
}
spec["paths"]["/healthz"] = {"get": {
    "operationId": "healthCheck", "responses": {"200": {
        "description": "Health", "content": {"application/json": {"schema": {"$ref": "#/components/schemas/HealthStatus"}}}
    }}
}}
(ROOT / "lib/api-spec/openapi.yaml").write_text(json.dumps(spec, indent=2) + "\n")
subprocess.run(["pnpm", "--filter", "@workspace/api-spec", "run", "codegen"], cwd=ROOT, check=True)
