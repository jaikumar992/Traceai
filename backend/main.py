from fastapi import FastAPI, File, UploadFile, Form, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import uvicorn
import os
import uuid
import shutil
import json
import tempfile
from datetime import datetime
from typing import Optional
from pathlib import Path

from database import get_db, init_db, SessionLocal
from models import MissingPerson, ScanResult
from face_matcher import FaceMatcher
from schemas import MissingPersonCreate, ScanResponse, PersonResponse
from email_service import (
    send_match_email,
    send_report_confirmation,
    send_police_alert,          # ✅ NEW
    send_family_notification,   # ✅ NEW
    send_location_alert,        # ✅ NEW
)
from pdf_generator import generate_scan_report

app = FastAPI(title="TraceAI API", version="1.0.0")

# CORS - allow frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve uploaded images
os.makedirs("uploads", exist_ok=True)
os.makedirs("database_photos", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")
app.mount("/database_photos", StaticFiles(directory="database_photos"), name="database_photos")

face_matcher = FaceMatcher()

@app.on_event("startup")
async def startup():
    init_db()

@app.get("/")
def root():
    return {"status": "TraceAI API running", "version": "1.0.0"}

@app.get("/health")
def health():
    return {"status": "ok", "timestamp": datetime.utcnow().isoformat()}

# ── Report a missing person ──────────────────────────────────────────────────
@app.post("/api/report", response_model=PersonResponse)
async def report_missing_person(
    name: str = Form(...),
    age: int = Form(...),
    gender: str = Form(...),
    last_seen_location: str = Form(...),
    last_seen_date: str = Form(...),
    contact_name: str = Form(...),
    contact_phone: str = Form(...),
    contact_email: str = Form(""),
    description: str = Form(""),
    photo: UploadFile = File(...),
):
    file_ext = photo.filename.split(".")[-1]
    filename = f"{uuid.uuid4()}.{file_ext}"
    filepath = f"uploads/{filename}"
    with open(filepath, "wb") as f:
        shutil.copyfileobj(photo.file, f)

    db = SessionLocal()
    try:
        person = MissingPerson(
            id=str(uuid.uuid4()),
            name=name,
            age=age,
            gender=gender,
            last_seen_location=last_seen_location,
            last_seen_date=last_seen_date,
            contact_name=contact_name,
            contact_phone=contact_phone,
            contact_email=contact_email,
            description=description,
            photo_path=filepath,
            status="missing",
            reported_at=datetime.utcnow(),
        )
        db.add(person)
        db.commit()
        db.refresh(person)
        return PersonResponse.from_orm(person)
    finally:
        db.close()

# ── Scan / match a photo ─────────────────────────────────────────────────────
@app.post("/api/scan", response_model=ScanResponse)
async def scan_photo(
    photo: UploadFile = File(...),
    search_radius: str = Form("50km"),
    location: str = Form(""),
):
    file_ext = photo.filename.split(".")[-1]
    query_path = f"uploads/query_{uuid.uuid4()}.{file_ext}"
    with open(query_path, "wb") as f:
        shutil.copyfileobj(photo.file, f)

    db = SessionLocal()
    try:
        persons = db.query(MissingPerson).filter(MissingPerson.status == "missing").all()

        if not persons:
            return ScanResponse(
                scan_id=str(uuid.uuid4()),
                matches=[],
                total_scanned=0,
                scan_time=0.0,
                message="No records in database yet. Add missing persons first."
            )

        results = face_matcher.match(query_path, persons)

        scan = ScanResult(
            id=str(uuid.uuid4()),
            query_photo=query_path,
            matches_found=len(results["matches"]),
            scan_time=results["scan_time"],
            location=location,
            scanned_at=datetime.utcnow(),
        )
        db.add(scan)
        db.commit()

        if results["matches"]:
            for match in results["matches"]:
                try:
                    conf = match.confidence if hasattr(match, "confidence") else match.get("confidence", 0)
                    pid  = match.person_id  if hasattr(match, "person_id")  else match.get("person_id", "")
                    if conf >= 50:
                        matched_person = db.query(MissingPerson).filter(MissingPerson.id == pid).first()
                        if matched_person and matched_person.contact_email:
                            send_match_email(
                                to_email=matched_person.contact_email,
                                family_name=matched_person.contact_name or "Family",
                                missing_person_name=matched_person.name,
                                match_confidence=conf,
                                location=location or matched_person.last_seen_location,
                            )
                except Exception as email_err:
                    print(f"Email error: {email_err}")

        return ScanResponse(
            scan_id=scan.id,
            matches=results["matches"],
            total_scanned=results["total_scanned"],
            scan_time=results["scan_time"],
            message=f"Scan complete. {len(results['matches'])} match(es) found."
        )
    finally:
        db.close()

# ── Get all missing persons ──────────────────────────────────────────────────
@app.get("/api/persons")
def get_all_persons():
    db = SessionLocal()
    try:
        persons = db.query(MissingPerson).order_by(MissingPerson.reported_at.desc()).all()
        return [PersonResponse.from_orm(p) for p in persons]
    finally:
        db.close()

# ── Get single person ────────────────────────────────────────────────────────
@app.get("/api/persons/{person_id}")
def get_person(person_id: str):
    db = SessionLocal()
    try:
        person = db.query(MissingPerson).filter(MissingPerson.id == person_id).first()
        if not person:
            raise HTTPException(status_code=404, detail="Person not found")
        return PersonResponse.from_orm(person)
    finally:
        db.close()

# ── Update status ────────────────────────────────────────────────────────────
@app.patch("/api/persons/{person_id}/status")
def update_status(person_id: str, status: str = Form(...)):
    db = SessionLocal()
    try:
        person = db.query(MissingPerson).filter(MissingPerson.id == person_id).first()
        if not person:
            raise HTTPException(status_code=404, detail="Person not found")
        person.status = status
        db.commit()
        return {"success": True, "status": status}
    finally:
        db.close()

# ── Stats ─────────────────────────────────────────────────────────────────────
@app.get("/api/stats")
def get_stats():
    db = SessionLocal()
    try:
        total   = db.query(MissingPerson).count()
        missing = db.query(MissingPerson).filter(MissingPerson.status == "missing").count()
        found   = db.query(MissingPerson).filter(MissingPerson.status == "found").count()
        scans   = db.query(ScanResult).count()
        return {"total_reported": total, "currently_missing": missing, "found": found, "total_scans": scans}
    finally:
        db.close()

# ── PDF - Person Profile ──────────────────────────────────────────────────────
@app.post("/api/report/pdf/{person_id}")
async def download_person_pdf(person_id: str):
    db = SessionLocal()
    try:
        person = db.query(MissingPerson).filter(MissingPerson.id == person_id).first()
        if not person:
            raise HTTPException(status_code=404, detail="Person not found")
        person_data = {
            "name": person.name, "age": person.age, "gender": person.gender,
            "last_seen_location": person.last_seen_location, "last_seen_date": str(person.last_seen_date),
            "contact_name": person.contact_name, "contact_phone": person.contact_phone,
            "contact_email": person.contact_email, "description": person.description,
            "photo_path": person.photo_path,
        }
        scan_data = {"scan_id": str(uuid.uuid4()), "matches": [], "total_scanned": 0, "scan_time": 0, "location": person.last_seen_location}
        tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".pdf", prefix="traceai_")
        tmp.close()
        generate_scan_report(scan_data, person_data, tmp.name)
        return FileResponse(tmp.name, media_type="application/pdf", filename=f"TraceAI_{person.name.replace(' ', '_')}_Report.pdf")
    finally:
        db.close()

# ── PDF - Scan Result ──────────────────────────────────────────────────────────
@app.post("/api/scan/pdf")
async def download_scan_pdf(
    person_id: str = Form(...),
    scan_id: str = Form(...),
    matches: str = Form("[]"),
    total_scanned: int = Form(0),
    scan_time: float = Form(0.0),
    location: str = Form(""),
    query_photo: UploadFile = File(None),
):
    db = SessionLocal()
    try:
        person = db.query(MissingPerson).filter(MissingPerson.id == person_id).first()
        if not person:
            raise HTTPException(status_code=404, detail="Person not found")
        person_data = {
            "name": person.name, "age": person.age, "gender": person.gender,
            "last_seen_location": person.last_seen_location, "last_seen_date": str(person.last_seen_date),
            "contact_name": person.contact_name, "contact_phone": person.contact_phone,
            "contact_email": person.contact_email, "description": person.description,
            "photo_path": person.photo_path,
        }
        scan_data = {"scan_id": scan_id, "matches": json.loads(matches), "total_scanned": total_scanned, "scan_time": scan_time, "location": location}
        query_path = None
        if query_photo:
            ext = query_photo.filename.split(".")[-1]
            query_path = f"uploads/pdf_query_{uuid.uuid4()}.{ext}"
            with open(query_path, "wb") as f:
                shutil.copyfileobj(query_photo.file, f)
        tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".pdf", prefix="traceai_scan_")
        tmp.close()
        generate_scan_report(scan_data, person_data, tmp.name, query_path)
        return FileResponse(tmp.name, media_type="application/pdf", filename=f"TraceAI_Scan_{person.name.replace(' ', '_')}.pdf")
    finally:
        db.close()

# ── Alert Police ──────────────────────────────────────────────────────────────
@app.post("/api/alert/police")
async def alert_police(
    person_id: str = Form(...),
    match_confidence: float = Form(...),
    location: str = Form(""),
):
    db = SessionLocal()
    try:
        person = db.query(MissingPerson).filter(MissingPerson.id == person_id).first()
        if not person:
            raise HTTPException(status_code=404, detail="Person not found")
        success = send_police_alert(
            missing_person_name=person.name,
            match_confidence=match_confidence,
            location=location or person.last_seen_location,
            age=person.age,
            gender=person.gender,
            contact_name=person.contact_name,
            contact_phone=person.contact_phone,
            case_id=person.id,
        )
        return {"success": success, "message": "Police alert sent!" if success else "Email failed"}
    finally:
        db.close()

# ── Notify Family ──────────────────────────────────────────────────────────────
@app.post("/api/alert/family")
async def notify_family(
    person_id: str = Form(...),
    match_confidence: float = Form(...),
    location: str = Form(""),
):
    db = SessionLocal()
    try:
        person = db.query(MissingPerson).filter(MissingPerson.id == person_id).first()
        if not person:
            raise HTTPException(status_code=404, detail="Person not found")
        if not person.contact_email:
            raise HTTPException(status_code=400, detail="No contact email found for this person")
        success = send_family_notification(
            to_email=person.contact_email,
            family_name=person.contact_name or "Family",
            missing_person_name=person.name,
            match_confidence=match_confidence,
            location=location or person.last_seen_location,
            scan_time=datetime.utcnow().strftime("%d %b %Y, %H:%M UTC"),
        )
        return {"success": success, "message": "Family notified!" if success else "Email failed"}
    finally:
        db.close()

# ── Location Alert ─────────────────────────────────────────────────────────────
@app.post("/api/alert/location")
async def location_alert(
    person_id: str = Form(...),
    match_confidence: float = Form(...),
    location: str = Form(""),
    latitude: float = Form(None),
    longitude: float = Form(None),
):
    db = SessionLocal()
    try:
        person = db.query(MissingPerson).filter(MissingPerson.id == person_id).first()
        if not person:
            raise HTTPException(status_code=404, detail="Person not found")
        if not person.contact_email:
            raise HTTPException(status_code=400, detail="No contact email found")
        success = send_location_alert(
            to_email=person.contact_email,
            family_name=person.contact_name or "Family",
            missing_person_name=person.name,
            location=location or person.last_seen_location,
            match_confidence=match_confidence,
            latitude=latitude,
            longitude=longitude,
        )
        return {"success": success, "message": "Location alert sent!" if success else "Email failed"}
    finally:
        db.close()

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)