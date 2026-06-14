from fastapi import APIRouter, HTTPException
from app.config import logs_collection
from app.models import Log
from app.utils import detect_anomaly
from pymongo.errors import PyMongoError

router = APIRouter()

@router.post("/logs")
def create_log(log: Log):
    result = detect_anomaly(log.message, log.level)

    log_entry = {
        "timestamp": log.timestamp,
        "level": log.level,
        "message": log.message,
        "service": log.service,
        "anomaly_score": result["score"],
        "is_anomaly": result["is_anomaly"]
    }

    # Insert into MongoDB
    try:
        inserted = logs_collection.insert_one(log_entry)
        log_entry["_id"] = str(inserted.inserted_id)
        if hasattr(log_entry["timestamp"], "isoformat"):
            log_entry["timestamp"] = log_entry["timestamp"].isoformat()
        else:
            log_entry["timestamp"] = str(log_entry["timestamp"])
        return log_entry
    except PyMongoError as e:
        raise HTTPException(status_code=503, detail=f"Database error: {str(e)}")


@router.get("/logs")
def get_logs():
    logs = []
    try:
        for log in logs_collection.find().sort("timestamp", -1).limit(100):
            log["_id"] = str(log["_id"])
            if "timestamp" in log:
                if hasattr(log["timestamp"], "isoformat"):
                    log["timestamp"] = log["timestamp"].isoformat()
                else:
                    log["timestamp"] = str(log["timestamp"])
            logs.append(log)
        return logs
    except PyMongoError as e:
        raise HTTPException(status_code=503, detail=f"Database error: {str(e)}")


@router.get("/anomalies")
def get_anomalies():
    anomalies = []
    try:
        for log in logs_collection.find({"is_anomaly": True}).sort("timestamp", -1).limit(50):
            log["_id"] = str(log["_id"])
            if "timestamp" in log:
                if hasattr(log["timestamp"], "isoformat"):
                    log["timestamp"] = log["timestamp"].isoformat()
                else:
                    log["timestamp"] = str(log["timestamp"])
            anomalies.append(log)
        return anomalies
    except PyMongoError as e:
        raise HTTPException(status_code=503, detail=f"Database error: {str(e)}")