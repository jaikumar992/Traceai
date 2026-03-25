from pydantic import BaseModel
from typing import Optional

class MatchResult(BaseModel):
    person_id:          str
    name:               str
    age:                Optional[int]  = None
    last_seen_location: Optional[str]  = ""
    photo_path:         Optional[str]  = ""
    confidence:         float          = 0
    distance:           float          = 0
    source:             str            = "database"

    class Config:
        from_attributes = True