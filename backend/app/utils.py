import random

def detect_anomaly(log_message: str, level: str = "INFO"):
    """
    Enhanced AI-like anomaly detection logic.
    Later you can replace this with ML model.
    """

    error_keywords = ["fail", "error", "crash", "timeout", "exception", "fatal", "critical"]

    score = 0

    # Check for error keywords in message
    for word in error_keywords:
        if word in log_message.lower():
            score += 25

    # Add score based on log level severity
    if level.upper() in ["ERROR", "CRITICAL", "FATAL"]:
        score += 40
    elif level.upper() == "WARNING":
        score += 15

    # Random noise to simulate AI behavior
    score += random.randint(0, 15)

    # Lower threshold: 30 instead of 50 for better sensitivity
    is_anomaly = score > 30

    return {
        "score": score,
        "is_anomaly": is_anomaly
    }