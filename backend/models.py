from sqlalchemy import Column, String, Integer, Float, DateTime, Text
from database import Base
from datetime import datetime

class MissingPerson(Base):
    __tablename__ = "missing_persons"
    id                 = Column(String, primary_key=True)
    name               = Column(String, nullable=False)
    age                = Column(Integer)
    gender             = Column(String, default="")
    last_seen_location = Column(String, default="")
    last_seen_date     = Column(String, default="")
    contact_name       = Column(String, default="")
    contact_phone      = Column(String, default="")
    contact_email      = Column(String, default="")
    description        = Column(Text, default="")
    photo_path         = Column(String, default="")
    status             = Column(String, default="missing")
    detected_location  = Column(String, default="")
    detected_at        = Column(String, default="")
    detected_coords    = Column(String, default="")
    reported_at        = Column(DateTime, default=datetime.utcnow)

class ScanResult(Base):
    __tablename__ = "scan_results"
    id          = Column(String, primary_key=True)
    query_path  = Column(String, default="")
    scanned_at  = Column(DateTime, default=datetime.utcnow)
    match_count = Column(Integer, default=0)