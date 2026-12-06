"""Build and execute the real stack on an isolated, disposable Docker network.

No Replit database credentials are passed to containers. A random local-only
database password lives in the child process environment and is never printed.
"""
import os
from pathlib import Path
import secrets
import subprocess
import uuid

ROOT = Path(__file__).resolve().parents[1]
env = os.environ.copy()
env.update(POSTGRES_PASSWORD=secrets.token_hex(24), FIXDESK_IMAGE_TAG="verification",
           PUBLIC_ORIGIN="http://localhost:3000")
compose = ["docker", "compose", "--project-name", "fixdesk-verify-" + uuid.uuid4().hex[:8]]


def run(*args):
    subprocess.run([*compose, *args], cwd=ROOT, env=env, check=True)


try:
    run("config", "--quiet")
    run("--progress", "plain", "build")
    run("up", "--detach", "--wait", "--wait-timeout", "120")
    for action in ("initial", "snapshot", "priority", "auth"):
        run("exec", "-T", "backend", "python", "-m", "backend.manage", action, "--development")
    run("exec", "-T", "backend", "python", "-m", "pytest", "tests", "-q")
    # Prove the named PostgreSQL volume retains an actual request and its history
    # across independent application-process restarts.
    restart_title = "restart-proof-" + uuid.uuid4().hex[:12]
    write_probe = (
        "from backend.db import connection\n"
        "with connection() as db:\n"
        f" row=db.execute(\"INSERT INTO requests(user_id,category_id,title,description,status,created_at,priority) VALUES(1001,1,'{restart_title}','Docker persistence probe','Submitted',now(),'normal') RETURNING id\").fetchone()\n"
        " db.execute(\"INSERT INTO status_history(request_id,changed_by,old_status,new_status,changed_at) VALUES(%s,1001,NULL,'Submitted',now())\",(row['id'],))\n"
        " print(row['id'])\n"
    )
    run("exec", "-T", "backend", "python", "-c", write_probe)
    run("restart", "backend", "frontend")
    run("up", "--detach", "--wait", "--wait-timeout", "120")
    verify_probe = (
        "from backend.db import connection\n"
        "with connection() as db:\n"
        f" row=db.execute(\"SELECT id FROM requests WHERE title='{restart_title}'\").fetchone()\n"
        " assert row, 'request did not survive app restart'\n"
        " history=db.execute(\"SELECT count(*) AS n FROM status_history WHERE request_id=%s\",(row['id'],)).fetchone()['n']\n"
        " assert history==1, 'request history did not survive app restart'\n"
        " print('Docker persistence: request and history survived backend and frontend restarts')\n"
    )
    run("exec", "-T", "backend", "python", "-c", verify_probe)
    # Container-to-container network plus actual production Next.js HTTP process.
    run("exec", "-T", "frontend", "node", "-e",
        "Promise.all([fetch('http://localhost:3000/login'),fetch('http://localhost:3000/api/health'),"
        "fetch('http://localhost:3000/api/me')]).then(async r=>{"
        "if(r[0].status!==200||r[1].status!==200||r[2].status!==401)process.exit(1);"
        "const health=await r[1].json();if(health.status!=='ok'||health.database!=='connected')process.exit(1);"
        "console.log('Docker HTTP: Next.js login 200, frontend→API→PostgreSQL health 200, unauthenticated API 401')})"
        ".catch(()=>process.exit(1))")
    print("DOCKER EXECUTION VERIFIED: both images built, stack ran, real PostgreSQL migrations and tests passed.")
finally:
    # Removes only this script's uniquely named containers and disposable volume.
    subprocess.run([*compose, "down", "--volumes", "--remove-orphans"], cwd=ROOT, env=env, check=False)
