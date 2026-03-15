from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class MissingPersonCreate(BaseModel):
    name: str
    age: int
    gender: str
    last_seen_location: str
    last_seen_date: str
    contact_name: str
    contact_phone: str
    description: Optional[str] = ""

class PersonResponse(BaseModel):
    id: str
    name: str
    age: int
    gender: str
    last_seen_location: str
    last_seen_date: str
    contact_name: str
    contact_phone: str
    description: str
    photo_path: str
    status: str
    reported_at: datetime

    class Config:
        from_attributes = True

class MatchResult(BaseModel):
    person_id: str
    name: str
    age: int
    last_seen_location: str
    photo_path: str
    confidence: float          # 0–100
    distance: float            # face embedding distance
    source: str                # "database"

class ScanResponse(BaseModel):
    scan_id: str
    matches: List[MatchResult]
    total_scanned: int
    scan_time: float
    message: str
