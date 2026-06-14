import os
import requests
import random
import time
from datetime import datetime

URL = os.getenv("BACKEND_URL", "http://127.0.0.1:8000/logs")

levels = ["INFO", "WARNING", "ERROR"]
services = ["auth", "payment", "database", "api"]

messages = [
    "User login successful",
    "Payment processed",
    "Database timeout error",
    "Service crashed unexpectedly",
    "API request failed"
]

print("🚀 Log Generator Started...")

while True:
    log = {
        "timestamp": datetime.utcnow().isoformat(),
        "level": random.choice(levels),
        "message": random.choice(messages),
        "service": random.choice(services)
    }

    try:
        res = requests.post(URL, json=log)
        print("Sent:", log)
    except Exception as e:
        print("Error:", e)

    time.sleep(2)
