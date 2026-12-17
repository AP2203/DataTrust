from fastapi import FastAPI
from app.core.database import engine, Base
from app.models import User, Dataset, CleaningHistory, DriftHistory
from app.api.routes import router
from app.api.auth import router as auth_router
from fastapi import Depends
from app.core.dependencies import get_current_user
from app.schemas.auth import UserResponse

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="DataTrust API",
    description="Autonomous Data Quality Engine",
    version="1.0.0"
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
    return {"status": "healthy"}
@app.get("/api/auth/me", response_model=UserResponse)
def get_my_profile(current_user=Depends(get_current_user)):
    return current_user
