"""FastAPI is the only runtime API: verified identity and scope on every query."""
import csv
import io

from fastapi import APIRouter, Depends, FastAPI, HTTPException, Query, Request
from fastapi.responses import RedirectResponse, Response
from psycopg import Connection

from .auth import current_user, router as auth_router
from .db import database
from .models import CategorySetting, ChangeStatus, CreateRequest, Event, Status

app = FastAPI(title="Fixdesk V2", version="2.0.0", docs_url="/api/docs",
              openapi_url="/api/openapi.json", redoc_url=None)
api = APIRouter(prefix="/api")
api.include_router(auth_router)

SELECT_REQUEST = """
 SELECT r.*, c.name AS category, rm.label AS room_label, u.residence_id,
        (r.status != 'Resolved' AND r.created_at <= now()-interval '48 hours') AS late
 FROM requests r JOIN users u ON u.id=r.user_id
 JOIN categories c ON c.id=r.category_id LEFT JOIN rooms rm ON rm.id=u.room_id
"""


@app.middleware("http")
async def private_responses(request: Request, call_next):
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-store"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    return response


def scope(user):
    return ("u.residence_id=%s", user["residence_id"]) if user["role"] == "staff" else ("r.user_id=%s", user["id"])


def staff(user):
    if user["role"] != "staff":
        raise HTTPException(403, "Only residence staff can perform this action")


def scoped_request(db, user, request_id, lock=False):
    condition, value = scope(user)
    row = db.execute(
        SELECT_REQUEST + f" WHERE r.id=%s AND {condition}" + (" FOR UPDATE OF r" if lock else ""),
        (request_id, value),
    ).fetchone()
    if not row:
        raise HTTPException(404, "Request not found")
    return row


def detail(db, user, request_id):
    row = scoped_request(db, user, request_id)
    row["history"] = db.execute(
        "SELECT * FROM status_history WHERE request_id=%s ORDER BY changed_at,id", (request_id,),
    ).fetchall()
    return row


def record(db, user, name, request_id=None):
    db.execute("INSERT INTO events(user_id,residence_id,name,request_id) VALUES(%s,%s,%s,%s)",
               (user["id"], user["residence_id"], name, request_id))


@api.get("/health")
@api.get("/healthz", include_in_schema=False)
def health(db=database):
    db.execute("SELECT 1")
    return {"status": "ok", "database": "connected"}


@app.get("/health", include_in_schema=False)
def root_health(db=database):
    return health(db)


@app.get("/docs", include_in_schema=False)
def docs():
    return RedirectResponse("/api/docs")


@api.get("/me")
def me(user=Depends(current_user)):
    return user


@api.get("/categories")
def categories(user=Depends(current_user), db=database):
    return db.execute("SELECT id,name FROM categories ORDER BY id").fetchall()


@api.get("/requests")
def requests(q: str = Query("", max_length=80), status: Status | None = None,
             category_id: int | None = Query(None, gt=0),
             user=Depends(current_user), db=database):
    condition, value = scope(user)
    clauses, params = [condition], [value]
    if q:
        # Treat search text literally, not as wildcard syntax.
        escaped = q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        clauses.append("(r.title ILIKE %s OR r.description ILIKE %s)")
        params.extend([f"%{escaped}%"] * 2)
    if status:
        clauses.append("r.status=%s")
        params.append(status)
    if category_id:
        clauses.append("r.category_id=%s")
        params.append(category_id)
    return db.execute(SELECT_REQUEST + " WHERE " + " AND ".join(clauses) + " ORDER BY r.created_at DESC,r.id DESC", params).fetchall()


@api.post("/requests", status_code=201)
def create(body: CreateRequest, user=Depends(current_user), db=database):
    if user["role"] != "student":
        raise HTTPException(403, "Only students can submit a request")
    if not db.execute("SELECT id FROM categories WHERE id=%s", (body.category_id,)).fetchone():
        raise HTTPException(422, [{"loc": ["body", "category_id"], "msg": "Choose a valid category", "type": "value_error"}])
    # The owner, residence, room, timestamps and initial status are never input fields.
    priority = db.execute(
        "SELECT default_priority FROM residence_category_settings WHERE residence_id=%s AND category_id=%s",
        (user["residence_id"], body.category_id),
    ).fetchone()
    row = db.execute(
        """INSERT INTO requests(user_id,category_id,title,description,status,created_at,priority)
           VALUES(%s,%s,%s,%s,'Submitted',now(),%s) RETURNING id""",
        (user["id"], body.category_id, body.title, body.description, priority["default_priority"] if priority else "normal"),
    ).fetchone()
    db.execute(
        """INSERT INTO status_history(request_id,changed_by,old_status,new_status,changed_at)
           VALUES(%s,%s,NULL,'Submitted',now())""", (row["id"], user["id"]),
    )
    record(db, user, "request_created", row["id"])
    return detail(db, user, row["id"])


@api.get("/requests/{request_id}")
def request_detail(request_id: int, user=Depends(current_user), db=database):
    return detail(db, user, request_id)


@api.delete("/requests/{request_id}", status_code=204)
def delete_request(request_id: int, user=Depends(current_user), db=database):
    row = scoped_request(db, user, request_id, lock=True)
    if user["role"] != "student":
        raise HTTPException(403, "Only students can delete their own requests")
    if row["status"] != "Submitted":
        raise HTTPException(409, "Only unstarted requests can be deleted")
    # Keep prior event rows and the deletion event, but detach their optional FK.
    # Status history is removed with the request; status changes are never erasable.
    db.execute("UPDATE events SET request_id=NULL WHERE request_id=%s", (request_id,))
    db.execute("DELETE FROM status_history WHERE request_id=%s", (request_id,))
    db.execute("DELETE FROM requests WHERE id=%s", (request_id,))
    record(db, user, "request_deleted")
    return Response(status_code=204)


@api.patch("/requests/{request_id}/status")
def change_status(request_id: int, body: ChangeStatus, user=Depends(current_user), db=database):
    row = scoped_request(db, user, request_id, lock=True)
    staff(user)  # Foreign IDs stay 404 even for a student.
    expected = {"Submitted": "In progress", "In progress": "Resolved"}.get(row["status"])
    if not expected or body.status != expected:
        raise HTTPException(409, "Advance exactly one stage. Resolved requests cannot change")
    db.execute("UPDATE requests SET status=%s WHERE id=%s", (body.status, request_id))
    db.execute(
        """INSERT INTO status_history(request_id,changed_by,old_status,new_status,changed_at)
           VALUES(%s,%s,%s,%s,now())""", (request_id, user["id"], row["status"], body.status),
    )
    record(db, user, "status_changed", request_id)
    return detail(db, user, request_id)


@api.get("/analytics")
def analytics(user=Depends(current_user), db=database):
    staff(user)
    return db.execute(
        """SELECT count(*) FILTER(WHERE r.status='Submitted') AS submitted,
                  count(*) FILTER(WHERE r.status='In progress') AS in_progress,
                  count(*) FILTER(WHERE r.status='Resolved') AS resolved, count(*) AS total,
                  avg(EXTRACT(EPOCH FROM (h.resolved_at-r.created_at))/3600)
                    FILTER(WHERE r.status='Resolved')::float AS mean_resolution_hours
           FROM requests r JOIN users u ON u.id=r.user_id
           LEFT JOIN LATERAL (SELECT min(changed_at) AS resolved_at FROM status_history
                              WHERE request_id=r.id AND new_status='Resolved') h ON true
           WHERE u.residence_id=%s""", (user["residence_id"],),
    ).fetchone()


@api.get("/settings/categories")
def category_settings(user=Depends(current_user), db=database):
    staff(user)
    return db.execute(
        """SELECT c.id AS category_id,c.name,coalesce(s.default_priority,'normal') AS default_priority
           FROM categories c LEFT JOIN residence_category_settings s
             ON s.category_id=c.id AND s.residence_id=%s ORDER BY c.id""", (user["residence_id"],),
    ).fetchall()


@api.patch("/settings/categories/{category_id}")
def update_setting(category_id: int, body: CategorySetting, user=Depends(current_user), db=database):
    staff(user)
    category = db.execute("SELECT name FROM categories WHERE id=%s", (category_id,)).fetchone()
    if not category:
        raise HTTPException(404, "Category not found")
    db.execute(
        """INSERT INTO residence_category_settings(residence_id,category_id,default_priority)
           VALUES(%s,%s,%s) ON CONFLICT(residence_id,category_id)
           DO UPDATE SET default_priority=excluded.default_priority""",
        (user["residence_id"], category_id, body.default_priority),
    )
    record(db, user, "category_priority_changed")
    return {"category_id": category_id, "name": category["name"], "default_priority": body.default_priority}


def csv_safe(value):
    value = str(value)
    return "'" + value if value.lstrip().startswith(("=", "+", "-", "@", "\t", "\r")) else value


@api.get("/exports/open.csv")
def export(user=Depends(current_user), db=database):
    staff(user)
    rows = db.execute(
        SELECT_REQUEST + " WHERE u.residence_id=%s AND r.status != 'Resolved' ORDER BY r.id",
        (user["residence_id"],),
    ).fetchall()
    fields = ["id", "title", "category", "room_label", "status", "priority", "created_at"]
    stream = io.StringIO()
    writer = csv.writer(stream)
    writer.writerow(fields)
    writer.writerows([[csv_safe(row[key]) for key in fields] for row in rows])
    record(db, user, "open_requests_exported")
    return Response(stream.getvalue(), media_type="text/csv",
                    headers={"Content-Disposition": 'attachment; filename="fixdesk-open-requests.csv"'})


@api.post("/events", status_code=201)
def event(body: Event, user=Depends(current_user), db=database):
    if body.name == "request_detail_view" and body.request_id is None:
        raise HTTPException(422, "request_id is required for a detail event")
    if body.request_id is not None:
        scoped_request(db, user, body.request_id)
    record(db, user, body.name, body.request_id)
    return {"recorded": True}


app.include_router(api)
