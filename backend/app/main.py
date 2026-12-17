from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.database import Base
from app.models import User, Dataset, CleaningHistory, DriftHistory, CleaningPreview
from app.api.routes import router
from app.api.auth import router as auth_router
from fastapi import Depends, HTTPException
from sqlalchemy import text
from app.core.config import settings
from app.core.logging_config import setup_logging
from app.core.dependencies import get_current_user
from app.schemas.auth import UserResponse


setup_logging()

app = FastAPI(
    title="DataTrust API",
    description="Autonomous Data Quality Engine",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(router)
app.include_router(auth_router)
@app.get("/")
def home():
    return {
        "message": "Welcome to DataTrust API",
        "status": "running"
    }

@app.get("/health")
def health_check():
    try:
        from app.core.database import engine
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return {"status": "healthy", "database": "connected"}
    except Exception:
        raise HTTPException(status_code=503, detail="Service unavailable")
@app.get("/api/auth/me", response_model=UserResponse)
def get_my_profile(current_user=Depends(get_current_user)):
    return current_user
