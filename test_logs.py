#!/usr/bin/env python3
"""
Test script to send logs to the backend and verify MongoDB integration
"""

import requests
import json
from datetime import datetime

BASE_URL = "http://localhost:8000"

# Sample logs to send
test_logs = [
    {
        "timestamp": datetime.now().isoformat(),
        "level": "INFO",
        "message": "Application started successfully",
        "service": "auth-service"
    },
    {
        "timestamp": datetime.now().isoformat(),
        "level": "WARNING",
        "message": "High memory usage detected: 85%",
        "service": "api-gateway"
    },
    {
        "timestamp": datetime.now().isoformat(),
        "level": "ERROR",
        "message": "Database connection timeout after 30 seconds",
        "service": "database-service"
    },
    {
        "timestamp": datetime.now().isoformat(),
        "level": "DEBUG",
        "message": "User login attempt from IP 192.168.1.100",
        "service": "auth-service"
    },
    {
        "timestamp": datetime.now().isoformat(),
        "level": "INFO",
        "message": "Anomaly detected in request pattern",
        "service": "security-monitor"
    }
]

print("🔥 Testing Log Integration\n")

# Send logs
print("📤 Sending test logs...")
for i, log in enumerate(test_logs, 1):
    try:
        res = requests.post(f"{BASE_URL}/logs", json=log)
        if res.status_code == 200:
            print(f"  ✅ Log {i}: {res.json()['message']}")
        else:
            print(f"  ❌ Log {i}: Failed ({res.status_code})")
    except Exception as e:
        print(f"  ❌ Log {i}: {str(e)}")

print("\n📥 Fetching all logs...")
try:
    res = requests.get(f"{BASE_URL}/logs")
    logs = res.json()
    print(f"  ✅ Retrieved {len(logs)} logs from MongoDB\n")
    for log in logs[:3]:
        print(f"    - {log['level']}: {log['message']} ({log['service']})")
    if len(logs) > 3:
        print(f"    ... and {len(logs) - 3} more")
except Exception as e:
    print(f"  ❌ Error: {str(e)}")

print("\n🚨 Checking for anomalies...")
try:
    res = requests.get(f"{BASE_URL}/anomalies")
    anomalies = res.json()
    print(f"  ✅ Found {len(anomalies)} anomalies\n")
    for anomaly in anomalies:
        print(f"    - {anomaly['message']} (score: {anomaly['anomaly_score']:.2f})")
except Exception as e:
    print(f"  ❌ Error: {str(e)}")

print("\n✨ Test complete!")
