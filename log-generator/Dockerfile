FROM python:3.10-slim

WORKDIR /app

COPY generate_logs.py .

RUN pip install --no-cache-dir requests

CMD ["python", "generate_logs.py"]
