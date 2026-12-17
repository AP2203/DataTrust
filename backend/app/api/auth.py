from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
import redis

from app.core.database import get_db
from app.core.security import hash_password, verify_password, create_access_token
from app.core.redis_client import (
    check_login_limit,
    record_failed_login,
    reset_login_limit,
)
from app.models.user import User
from app.schemas.auth import UserCreate, UserLogin, Token, UserResponse

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/register", response_model=UserResponse, status_code=201)
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    email = user_data.email.lower()

    existing_user = db.query(User).filter(User.email == email).first()

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="Email is already registered"
        )

    new_user = User(
        email=email,
        hashed_password=hash_password(user_data.password)
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user


@router.post("/login", response_model=Token)
def login(
    user_data: UserLogin,
    request: Request,
    db: Session = Depends(get_db)
):
    ip_address = request.client.host if request.client else "unknown"

    try:
        if not check_login_limit(ip_address):
            raise HTTPException(
                status_code=429,
                detail="Too many failed login attempts. Try again later."
            )
    except redis.RedisError:
        raise HTTPException(
            status_code=503,
            detail="Login service temporarily unavailable"
        )

    email = user_data.email.lower()
    user = db.query(User).filter(User.email == email).first()

    if not user or not verify_password(
        user_data.password, user.hashed_password
    ):
        try:
            record_failed_login(ip_address)
        except redis.RedisError:
            raise HTTPException(
                status_code=503,
                detail="Login service temporarily unavailable"
            )

        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is inactive"
        )

    try:
        reset_login_limit(ip_address)
    except redis.RedisError:
        raise HTTPException(
            status_code=503,
            detail="Login service temporarily unavailable"
        )

    access_token = create_access_token({"sub": str(user.id)})

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }
