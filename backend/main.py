from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from typing import Optional
import os, uuid, shutil
from datetime import datetime

from database import init_db, SessionLocal
from models import MissingPerson, ScanResult
from face_matcher import FaceMatcher
from email_service import send_match_email, send_report_confirmation, \
    send_police_alert, send_family_notification, send_location_alert

# ── App init ──────────────────────────────────────────────────────────────────
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Static folders ────────────────────────────────────────────────────────────
os.makedirs("uploads", exist_ok=True)
os.makedirs("database_photos", exist_ok=True)
app.mount("/uploads",          StaticFiles(directory="uploads"),          name="uploads")
app.mount("/database_photos",  StaticFiles(directory="database_photos"),  name="database_photos")

# ── Face matcher singleton ────────────────────────────────────────────────────
face_matcher = FaceMatcher()

# ── Startup ───────────────────────────────────────────────────────────────────
@app.on_event("startup")
async def startup():
    init_db()
    print("✅ Database initialized")

# ─────────────────────────────────────────────────────────────────────────────
# 1. REPORT MISSING PERSON
# ─────────────────────────────────────────────────────────────────────────────
@app.post("/api/report")
async def report_missing(
    name:               str        = Form(...),
    age:                int        = Form(...),
    gender:             str        = Form(""),
    last_seen_location: str        = Form(...),
    last_seen_date:     str        = Form(""),
    contact_name:       str        = Form(...),
    contact_phone:      str        = Form(...),
    contact_email:      str        = Form(""),
    description:        str        = Form(""),
    photo:              UploadFile = File(...),
):
    db = SessionLocal()
    try:
        ext      = os.path.splitext(photo.filename)[1] or ".jpg"
        filename = f"{uuid.uuid4()}{ext}"
        filepath = os.path.join("database_photos", filename)

        with open(filepath, "wb") as f:
            shutil.copyfileobj(photo.file, f)

        person = MissingPerson(
            id                 = str(uuid.uuid4()),
            name               = name,
            age                = age,
            gender             = gender,
            last_seen_location = last_seen_location,
            last_seen_date     = last_seen_date,
            contact_name       = contact_name,
            contact_phone      = contact_phone,
            contact_email      = contact_email,
            description        = description,
            photo_path         = filepath,
            status             = "missing",
            reported_at        = datetime.utcnow(),
        )
        db.add(person)
        db.commit()
        db.refresh(person)

        # Confirmation email (optional)
        if contact_email:
            try:
                send_report_confirmation(contact_email, name, contact_name)
            except Exception as e:
                print(f"Email error: {e}")

        return {"success": True, "person_id": person.id, "message": "Report submitted"}

    except Exception as e:
        db.rollback()
        print(f"REPORT ERROR: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        db.close()

# ─────────────────────────────────────────────────────────────────────────────
# 2. AI FACE SCAN
# ─────────────────────────────────────────────────────────────────────────────
@app.post("/api/scan")
async def scan_photo(
    photo:         UploadFile = File(...),
    location:      str        = Form(""),
    search_radius: str        = Form(""),
):
    scan_id    = str(uuid.uuid4())
    query_path = os.path.join("uploads", f"scan_{scan_id}.jpg")

    with open(query_path, "wb") as f:
        shutil.copyfileobj(photo.file, f)

    db = SessionLocal()
    try:
        persons = db.query(MissingPerson).filter(MissingPerson.status == "missing").all()
        results = face_matcher.match(query_path, persons)

        # Save scan count
        scan_rec = ScanResult(
            id         = scan_id,
            query_path = query_path,
            scanned_at = datetime.utcnow(),
            match_count= len(results["matches"]),
        )
        db.add(scan_rec)
        db.commit()

        # Auto alert if high confidence match
        matches = results["matches"]
        if matches:
            top = matches[0]
            if top.confidence >= 60:
                person = db.query(MissingPerson).filter(MissingPerson.id == top.person_id).first()
                if person and person.contact_email:
                    try:
                        send_match_email(
                            person.contact_email,
                            person.name,
                            top.confidence,
                            location or "Unknown",
                        )
                    except Exception as e:
                        print(f"Alert email error: {e}")

        return {
            "scan_id":       scan_id,
            "matches":       [m.__dict__ if hasattr(m, '__dict__') else m for m in matches],
            "total_scanned": results["total_scanned"],
            "scan_time":     results["scan_time"],
            "location":      location,
        }

    except Exception as e:
        print(f"SCAN ERROR: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        db.close()

# ─────────────────────────────────────────────────────────────────────────────
# 3. GET ALL PERSONS
# ─────────────────────────────────────────────────────────────────────────────
@app.get("/api/persons")
async def get_persons():
    db = SessionLocal()
    try:
        persons = db.query(MissingPerson).order_by(MissingPerson.reported_at.desc()).all()
        return [
            {
                "id": p.id, "name": p.name, "age": p.age,
                "gender": p.gender, "status": p.status,
                "last_seen_location": p.last_seen_location,
                "last_seen_date": p.last_seen_date,
                "contact_name": p.contact_name,
                "contact_phone": p.contact_phone,
                "contact_email": p.contact_email,
                "description": p.description,
                "photo_path": p.photo_path,
                "reported_at": str(p.reported_at),
            }
            for p in persons
        ]
    finally:
        db.close()

# ─────────────────────────────────────────────────────────────────────────────
# 4. GET SINGLE PERSON
# ─────────────────────────────────────────────────────────────────────────────
@app.get("/api/persons/{person_id}")
async def get_person(person_id: str):
    db = SessionLocal()
    try:
        p = db.query(MissingPerson).filter(MissingPerson.id == person_id).first()
        if not p:
            raise HTTPException(status_code=404, detail="Person not found")
        return {
            "id": p.id, "name": p.name, "age": p.age,
            "gender": p.gender, "status": p.status,
            "last_seen_location": p.last_seen_location,
            "last_seen_date": p.last_seen_date,
            "contact_name": p.contact_name,
            "contact_phone": p.contact_phone,
            "contact_email": p.contact_email,
            "description": p.description,
            "photo_path": p.photo_path,
        }
    finally:
        db.close()

# ─────────────────────────────────────────────────────────────────────────────
# 5. UPDATE STATUS
# ─────────────────────────────────────────────────────────────────────────────
class StatusUpdate(BaseModel):
    status: str

@app.patch("/api/persons/{person_id}/status")
async def update_status(person_id: str, body: StatusUpdate):
    db = SessionLocal()
    try:
        p = db.query(MissingPerson).filter(MissingPerson.id == person_id).first()
        if not p:
            raise HTTPException(status_code=404, detail="Person not found")
        p.status = body.status
        db.commit()
        return {"success": True, "status": body.status}
    finally:
        db.close()

# ─────────────────────────────────────────────────────────────────────────────
# 6. STATS
# ─────────────────────────────────────────────────────────────────────────────
@app.get("/api/stats")
async def get_stats():
    db = SessionLocal()
    try:
        total   = db.query(MissingPerson).count()
        missing = db.query(MissingPerson).filter(MissingPerson.status == "missing").count()
        found   = db.query(MissingPerson).filter(MissingPerson.status == "found").count()
        scans   = db.query(ScanResult).count()
        return {
            "total_reported":    total,
            "currently_missing": missing,
            "found":             found,
            "total_scans":       scans,
        }
    finally:
        db.close()

# ─────────────────────────────────────────────────────────────────────────────
# 7. ALERT ENDPOINTS
# ─────────────────────────────────────────────────────────────────────────────
class AlertBody(BaseModel):
    person_id:   str
    person_name: Optional[str] = ""
    confidence:  Optional[float] = 0
    location:    Optional[str] = ""
    coordinates: Optional[str] = ""
    scan_id:     Optional[str] = ""
    recipient_email: Optional[str] = ""

@app.post("/api/alert/police")
async def alert_police(body: AlertBody):
    db = SessionLocal()
    try:
        p = db.query(MissingPerson).filter(MissingPerson.id == body.person_id).first()
        name = p.name if p else body.person_name
        send_police_alert(name, body.confidence, body.location, body.scan_id or "")
        return {"success": True}
    except Exception as e:
        print(f"Police alert error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        db.close()

@app.post("/api/alert/family")
async def alert_family(body: AlertBody):
    db = SessionLocal()
    try:
        p = db.query(MissingPerson).filter(MissingPerson.id == body.person_id).first()
        if not p:
            raise HTTPException(status_code=404, detail="Person not found")
        email = body.recipient_email or p.contact_email
        if not email:
            raise HTTPException(status_code=400, detail="No email found")
        send_family_notification(email, p.contact_name or "", p.name, body.confidence, body.location)
        return {"success": True}
    except Exception as e:
        print(f"Family alert error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        db.close()

@app.post("/api/alert/location")
async def alert_location(body: AlertBody):
    db = SessionLocal()
    try:
        p = db.query(MissingPerson).filter(MissingPerson.id == body.person_id).first()
        if not p:
            raise HTTPException(status_code=404, detail="Person not found")
        email = body.recipient_email or p.contact_email
        if not email:
            raise HTTPException(status_code=400, detail="No email found")
        send_location_alert(email, p.name, body.location, body.coordinates or "")
        return {"success": True}
    except Exception as e:
        print(f"Location alert error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        db.close()

# ─────────────────────────────────────────────────────────────────────────────
# 8. PDF ENDPOINTS
# ─────────────────────────────────────────────────────────────────────────────
from fastapi.responses import FileResponse
from pdf_generator import generate_scan_report

@app.post("/api/scan/pdf")
async def scan_pdf(
    person_id:     str = Form(...),
    scan_id:       str = Form(""),
    matches:       str = Form("[]"),
    total_scanned: int = Form(0),
    scan_time:     float = Form(0),
    location:      str = Form(""),
    query_photo:   UploadFile = File(None),
):
    import json
    db = SessionLocal()
    try:
        p = db.query(MissingPerson).filter(MissingPerson.id == person_id).first()
        person_data = {
            "name": p.name if p else "Unknown", "age": p.age if p else "",
            "gender": p.gender if p else "", "last_seen_location": p.last_seen_location if p else "",
            "last_seen_date": p.last_seen_date if p else "",
            "contact_name": p.contact_name if p else "",
            "contact_phone": p.contact_phone if p else "",
            "contact_email": p.contact_email if p else "",
            "description": p.description if p else "",
            "photo_path": p.photo_path if p else "",
        } if p else {}

        scan_data = {
            "scan_id": scan_id, "matches": json.loads(matches),
            "total_scanned": total_scanned, "scan_time": scan_time, "location": location,
        }

        query_path = None
        if query_photo:
            query_path = f"uploads/pdf_query_{uuid.uuid4()}.jpg"
            with open(query_path, "wb") as f:
                shutil.copyfileobj(query_photo.file, f)

        out_path = f"uploads/report_{uuid.uuid4()}.pdf"
        generate_scan_report(scan_data, person_data, out_path, query_path)
        return FileResponse(out_path, media_type="application/pdf", filename="TraceAI_Report.pdf")

    except Exception as e:
        print(f"PDF error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        db.close()

@app.post("/api/report/pdf/{person_id}")
async def person_pdf(person_id: str):
    db = SessionLocal()
    try:
        p = db.query(MissingPerson).filter(MissingPerson.id == person_id).first()
        if not p:
            raise HTTPException(status_code=404, detail="Person not found")
        person_data = {
            "name": p.name, "age": p.age, "gender": p.gender,
            "last_seen_location": p.last_seen_location,
            "last_seen_date": p.last_seen_date,
            "contact_name": p.contact_name, "contact_phone": p.contact_phone,
            "contact_email": p.contact_email, "description": p.description,
            "photo_path": p.photo_path,
        }
        scan_data = {"scan_id": "PROFILE", "matches": [], "total_scanned": 0, "scan_time": 0, "location": ""}
        out_path  = f"uploads/profile_{uuid.uuid4()}.pdf"
        generate_scan_report(scan_data, person_data, out_path)
        return FileResponse(out_path, media_type="application/pdf", filename=f"TraceAI_{p.name}.pdf")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        db.close()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)