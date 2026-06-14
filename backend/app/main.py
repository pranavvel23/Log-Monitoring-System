from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes import router
from app.config import get_cors

app = FastAPI(title="Log Monitoring System")

cors_config = get_cors()

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_config["allow_origins"],
    allow_credentials=cors_config["allow_credentials"],
    allow_methods=cors_config["allow_methods"],
    allow_headers=cors_config["allow_headers"],
)

app.include_router(router)

@app.get("/")
def home():
    return {"message": "Log Monitoring System Backend Running"}