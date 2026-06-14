from pydantic import BaseModel, Field
from datetime import datetime

class Log(BaseModel):
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    level: str
    message: str
    service: str
