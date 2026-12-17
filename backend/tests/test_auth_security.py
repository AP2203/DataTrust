from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from jose import jwt
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.core.config import settings
from app.core.database import Base, get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.core.security import create_access_token


@pytest.fixture
def test_client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    TestingSessionLocal = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=engine,
    )

    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    user = User(
        email="security-test@example.com",
        hashed_password="test-hash",
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    user_id = user.id
    db.close()

    def override_get_db():
        session = TestingSessionLocal()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as client:
        yield client, user_id

    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)
    engine.dispose()


def test_missing_token(test_client):
    client, _ = test_client
    response = client.get("/api/auth/me")
    assert response.status_code in (401, 403)


def test_invalid_token(test_client):
    client, _ = test_client
    response = client.get(
        "/api/auth/me",
        headers={"Authorization": "Bearer invalid.token.value"},
    )
    assert response.status_code == 401


def test_expired_token(test_client):
    client, user_id = test_client
    expired_token = jwt.encode(
        {
            "sub": str(user_id),
            "exp": datetime.now(timezone.utc) - timedelta(minutes=5),
        },
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM,
    )
    response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {expired_token}"},
    )
    assert response.status_code == 401


def test_valid_token(test_client):
    client, user_id = test_client
    token = create_access_token({"sub": str(user_id)})
    response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    assert response.json()["email"] == "security-test@example.com"


def test_inactive_user(test_client):
    client, user_id = test_client

    db_override = app.dependency_overrides[get_db]
    db = next(db_override())
    try:
        user = db.query(User).filter(User.id == user_id).first()
        user.is_active = False
        db.commit()
    finally:
        db.close()

    token = create_access_token({"sub": str(user_id)})
    response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 401


def test_user_cannot_access_or_delete_another_users_dataset(test_client):
    from app.models.dataset import Dataset

    client, user_a_id = test_client

    db_generator = app.dependency_overrides[get_db]()
    db = next(db_generator)

    try:
        user_b = User(
            email="another-user@example.com",
            hashed_password="test-hash",
            is_active=True,
        )
        db.add(user_b)
        db.commit()
        db.refresh(user_b)

        dataset = Dataset(
            user_id=user_b.id,
            filename="private.csv",
            file_path="uploads/private.csv",
            file_type="csv",
            row_count=10,
            column_count=2,
        )
        db.add(dataset)
        db.commit()
        db.refresh(dataset)
        other_dataset_id = dataset.id
    finally:
        db_generator.close()

    token = create_access_token({"sub": str(user_a_id)})
    headers = {"Authorization": f"Bearer {token}"}

    for endpoint in (
        f"/api/datasets/{other_dataset_id}/profile",
        f"/api/datasets/{other_dataset_id}/quality",
        f"/api/datasets/{other_dataset_id}/anomalies",
        f"/api/datasets/{other_dataset_id}",
    ):
        if endpoint.endswith(str(other_dataset_id)):
            response = client.delete(endpoint, headers=headers)
        else:
            response = client.get(endpoint, headers=headers)

        assert response.status_code == 404, (
            f"Unexpected access to {endpoint}: {response.status_code}"
        )

    db_generator = app.dependency_overrides[get_db]()
    db = next(db_generator)
    try:
        remaining = db.query(Dataset).filter(
            Dataset.id == other_dataset_id
        ).first()
        assert remaining is not None
        assert remaining.user_id != user_a_id
    finally:
        db_generator.close()


def test_user_cannot_access_another_users_cleaning_and_drift(test_client):
    from app.models.cleaning_history import CleaningHistory
    from app.models.drift_history import DriftHistory

    client, user_a_id = test_client

    db_generator = app.dependency_overrides[get_db]()
    db = next(db_generator)

    try:
        user_b = User(
            email="history-user@example.com",
            hashed_password="test-hash",
            is_active=True,
        )
        db.add(user_b)
        db.commit()
        db.refresh(user_b)

        cleaned_filename = "cleaned_" + "a" * 32 + ".csv"

        cleaning = CleaningHistory(
            user_id=user_b.id,
            original_filename="private.csv",
            cleaned_filename=cleaned_filename,
            cleaned_file_path="uploads/" + cleaned_filename,
            row_count=10,
            column_count=2,
        )

        drift = DriftHistory(
            user_id=user_b.id,
            reference_filename="reference.csv",
            current_filename="current.csv",
            compared_columns=2,
            drift_report={"status": "private"},
        )

        db.add_all([cleaning, drift])
        db.commit()
    finally:
        db_generator.close()

    token = create_access_token({"sub": str(user_a_id)})
    headers = {"Authorization": f"Bearer {token}"}

    cleaning_response = client.get("/api/clean/history", headers=headers)
    drift_response = client.get("/api/drift/history", headers=headers)
    download_response = client.get(
        f"/api/clean/download/{cleaned_filename}",
        headers=headers,
    )

    assert cleaning_response.status_code == 200
    assert cleaning_response.json()["total_records"] == 0

    assert drift_response.status_code == 200
    assert drift_response.json()["total_records"] == 0

    assert download_response.status_code == 404


def test_user_cannot_approve_another_users_cleaning_preview(test_client):
    from datetime import datetime, timedelta, timezone
    from app.models.cleaning_preview import CleaningPreview

    client, user_a_id = test_client

    db_generator = app.dependency_overrides[get_db]()
    db = next(db_generator)

    preview_id = "12345678-1234-5678-1234-567812345678"

    try:
        user_b = User(
            email="preview-user@example.com",
            hashed_password="test-hash",
            is_active=True,
        )
        db.add(user_b)
        db.commit()
        db.refresh(user_b)

        preview = CleaningPreview(
            id=preview_id,
            user_id=user_b.id,
            original_filename="private.csv",
            file_path="uploads/private.csv",
            file_type="csv",
            status="pending",
            expires_at=datetime.now(timezone.utc) + timedelta(minutes=30),
        )
        db.add(preview)
        db.commit()
    finally:
        db_generator.close()

    token = create_access_token({"sub": str(user_a_id)})
    headers = {"Authorization": f"Bearer {token}"}

    for approved in ("true", "false"):
        response = client.post(
            "/api/clean/approve",
            data={"preview_id": preview_id, "approved": approved},
            headers=headers,
        )
        assert response.status_code == 404

    db_generator = app.dependency_overrides[get_db]()
    db = next(db_generator)
    try:
        saved_preview = db.query(CleaningPreview).filter(
            CleaningPreview.id == preview_id
        ).first()
        assert saved_preview is not None
        assert saved_preview.status == "pending"
    finally:
        db_generator.close()


def test_rejects_path_traversal_download(test_client):
    client, user_id = test_client

    token = create_access_token({"sub": str(user_id)})
    headers = {"Authorization": f"Bearer {token}"}

    malicious_filenames = [
        "../datatrust.db",
        "../../etc/passwd",
        "/etc/passwd",
        "cleaned_../../secret.csv",
        "cleaned_" + "g" * 32 + ".csv",
    ]

    for filename in malicious_filenames:
        response = client.get(
            f"/api/clean/download/{filename}",
            headers=headers,
        )

        assert response.status_code in (400, 404), (
            f"Unexpected response for {filename}: {response.status_code}"
        )
