from sqlalchemy import Column, String, Integer, Float, DateTime, Text
from database import Base
from datetime import datetime

class MissingPerson(Base):
    __tablename__ = "missing_persons"

    id                 = Column(String, primary_key=True, index=True)
    name               = Column(String, nullable=False)
    age                = Column(Integer)
    gender             = Column(String)
    last_seen_location = Column(String)
    last_seen_date     = Column(String)
    contact_name       = Column(String)
    contact_phone      = Column(String)
    contact_email      = Column(String, default="")
    description        = Column(Text, default="")
    photo_path         = Column(String)
    status             = Column(String, default="missing")  # missing | found
    reported_at        = Column(DateTime, default=datetime.utcnow)

class ScanResult(Base):
    __tablename__ = "scan_results"

    id             = Column(String, primary_key=True, index=True)
    query_photo    = Column(String)
    matches_found  = Column(Integer, default=0)
    scan_time      = Column(Float, default=0.0)
    location       = Column(String, default="")
    scanned_at     = Column(DateTime, default=datetime.utcnow)
