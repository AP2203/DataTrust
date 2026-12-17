import json
import re
import uuid
from datetime import datetime, timezone, timedelta
from pathlib import Path
from app.models.drift_history import DriftHistory
from app.models.cleaning_history import CleaningHistory
from app.models.cleaning_preview import CleaningPreview
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError
from app.core.database import get_db
from app.models.dataset import Dataset
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends
from fastapi.responses import FileResponse
from starlette.background import BackgroundTask
from app.core.dependencies import get_current_user
from app.services.upload_service import save_dataset, UPLOAD_DIR
from app.services.storage_service import materialize_file, delete_file
from app.processing.file_reader import read_dataset
from app.services.quality_service import analyze_quality
from app.services.cleaning_service import (
    preview_cleaning,
    save_cleaned_dataset
)
from app.ml.anomaly_detection import detect_anomalies
from app.services.drift_service import detect_data_drift

router = APIRouter(prefix="/api", tags=["Data Quality"])


def read_stored_dataset(file_path: str, file_type: str):
    with materialize_file(file_path) as local_path:
        return read_dataset(local_path, file_type)



def cleanup_stored_file(file_path: str):
    try:
        delete_file(file_path)
    except Exception:
        pass



@router.post("/analyze")
async def analyze_uploaded_dataset(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    saved_file = await save_dataset(file, current_user.id)

    try:
        df = read_stored_dataset(
            saved_file["file_path"],
            saved_file["file_type"]
        )

        report = analyze_quality(df)
        anomalies = detect_anomalies(df)

        dataset = Dataset(
            user_id=current_user.id,
            filename=saved_file["filename"],
            file_path=saved_file["file_path"],
            file_type=saved_file["file_type"],
            row_count=len(df),
            column_count=len(df.columns)
        )

        db.add(dataset)
        db.commit()
        db.refresh(dataset)

        return {
            "message": "Dataset analyzed successfully",
            "dataset_id": dataset.id,
            "filename": saved_file["filename"],
            "file_size_bytes": saved_file["size_bytes"],
            "report": report,
            "anomaly_detection": anomalies
        }

    except HTTPException:
        db.rollback()
        cleanup_stored_file(saved_file["file_path"])
        raise

    except ValueError as error:
        db.rollback()
        cleanup_stored_file(saved_file["file_path"])
        raise HTTPException(status_code=400, detail=str(error))

    except SQLAlchemyError:
        db.rollback()
        cleanup_stored_file(saved_file["file_path"])
        raise HTTPException(
            status_code=500,
            detail="Database error while analyzing dataset"
        )

    except Exception:
        db.rollback()
        cleanup_stored_file(saved_file["file_path"])
        raise HTTPException(
            status_code=500,
            detail="Internal error while analyzing dataset"
        )


@router.get("/datasets")
def get_my_datasets(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    datasets = (
        db.query(Dataset)
        .filter(Dataset.user_id == current_user.id)
        .order_by(Dataset.created_at.desc())
        .all()
    )

    return {
        "total_datasets": len(datasets),
        "datasets": [
            {
                "id": dataset.id,
                "filename": dataset.filename,
                "file_type": dataset.file_type,
                "row_count": dataset.row_count,
                "column_count": dataset.column_count,
                "created_at": dataset.created_at
            }
            for dataset in datasets
        ]
    }


@router.delete("/datasets/{dataset_id}")
def delete_dataset(
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    dataset = (
        db.query(Dataset)
        .filter(
            Dataset.id == dataset_id,
            Dataset.user_id == current_user.id
        )
        .first()
    )

    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")

    stored_path = dataset.file_path

    if not stored_path.startswith("cloudinary://"):
        upload_root = Path(UPLOAD_DIR).resolve()
        file_path = Path(stored_path).resolve()

        try:
            file_path.relative_to(upload_root)
        except ValueError:
            raise HTTPException(
                status_code=500,
                detail="Dataset file path is outside the upload directory"
            )

    try:
        filename = dataset.filename
        db.delete(dataset)
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to delete dataset"
        )

    try:
        delete_file(stored_path)
    except Exception:
        pass

    return {
        "message": "Dataset deleted successfully",
        "dataset_id": dataset_id,
        "filename": filename
    }


@router.post("/clean/preview")
async def clean_dataset_preview(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    saved_file = await save_dataset(file, current_user.id)

    try:
        df = read_stored_dataset(saved_file["file_path"], saved_file["file_type"])
        result = preview_cleaning(df)

        preview_rows = json.loads(
            result["cleaned_df"].head(10).to_json(
                orient="records",
                date_format="iso"
            )
        )

        preview_id = str(uuid.uuid4())
        expires_at = datetime.now(timezone.utc) + timedelta(minutes=30)

        preview = CleaningPreview(
            id=preview_id,
            user_id=current_user.id,
            original_filename=saved_file["filename"],
            file_path=saved_file["file_path"],
            file_type=saved_file["file_type"],
            status="pending",
            expires_at=expires_at
        )

        db.add(preview)
        db.commit()

        return {
            "message": "Cleaning preview generated successfully",
            "preview_id": preview_id,
            "filename": saved_file["filename"],
            "summary": result["summary"],
            "preview_rows": preview_rows,
            "approval_required": True,
            "expires_at": expires_at.isoformat()
        }

    except HTTPException:
        db.rollback()
        cleanup_stored_file(saved_file["file_path"])
        raise

    except ValueError as error:
        db.rollback()
        cleanup_stored_file(saved_file["file_path"])
        raise HTTPException(status_code=400, detail=str(error))

    except SQLAlchemyError:
        db.rollback()
        cleanup_stored_file(saved_file["file_path"])
        raise HTTPException(status_code=500, detail="Database error while creating preview")

    except Exception:
        db.rollback()
        cleanup_stored_file(saved_file["file_path"])
        raise HTTPException(status_code=500, detail="Internal error while generating cleaning preview")


@router.post("/clean/approve")
def approve_cleaning(
    preview_id: str = Form(...),
    approved: bool = Form(...),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    preview = (
        db.query(CleaningPreview)
        .filter(
            CleaningPreview.id == preview_id,
            CleaningPreview.user_id == current_user.id
        )
        .first()
    )

    if not preview:
        raise HTTPException(status_code=404, detail="Cleaning preview not found")

    if preview.status != "pending":
        raise HTTPException(status_code=409, detail="This preview has already been used or is unavailable")

    def cleanup_file(file_path):
        try:
            delete_file(file_path)
        except Exception:
            pass

    expiry = preview.expires_at
    if expiry.tzinfo is None:
        expiry = expiry.replace(tzinfo=timezone.utc)

    if datetime.now(timezone.utc) >= expiry:
        preview.status = "expired"
        db.commit()
        cleanup_file(preview.file_path)
        raise HTTPException(status_code=410, detail="Cleaning preview has expired. Please upload again.")

    if not approved:
        preview.status = "rejected"
        db.commit()
        cleanup_file(preview.file_path)
        return {"message": "Cleaning preview rejected"}

    claimed = (
        db.query(CleaningPreview)
        .filter(
            CleaningPreview.id == preview_id,
            CleaningPreview.user_id == current_user.id,
            CleaningPreview.status == "pending"
        )
        .update(
            {"status": "processing"},
            synchronize_session=False
        )
    )

    if claimed != 1:
        db.rollback()
        raise HTTPException(status_code=409, detail="This preview is already being processed")

    db.commit()
    cleaned_file = None

    try:
        with materialize_file(preview.file_path) as source_path:
            df = read_dataset(source_path, preview.file_type)
            result = preview_cleaning(df)

            cleaned_file = save_cleaned_dataset(
                result["cleaned_df"],
                preview.file_type,
                current_user.id
            )

        history = CleaningHistory(
            user_id=current_user.id,
            original_filename=preview.original_filename,
            cleaned_filename=cleaned_file["filename"],
            cleaned_file_path=cleaned_file["file_path"],
            row_count=len(result["cleaned_df"]),
            column_count=len(result["cleaned_df"].columns)
        )

        preview.status = "approved"
        db.add(history)
        db.commit()

        cleanup_file(preview.file_path)

        return {
            "message": "Cleaning approved successfully",
            "original_filename": preview.original_filename,
            "cleaned_filename": cleaned_file["filename"],
            "summary": result["summary"],
            "download_url": f"/api/clean/download/{cleaned_file['filename']}"
        }

    except FileNotFoundError:
        db.rollback()
        if cleaned_file:
            cleanup_file(cleaned_file["file_path"])
        db.query(CleaningPreview).filter(
            CleaningPreview.id == preview_id,
            CleaningPreview.status == "processing"
        ).update({"status": "failed"})
        db.commit()
        cleanup_file(preview.file_path)
        raise HTTPException(status_code=404, detail="Original preview file is unavailable")

    except HTTPException:
        db.rollback()
        if cleaned_file:
            cleanup_file(cleaned_file["file_path"])
        db.query(CleaningPreview).filter(
            CleaningPreview.id == preview_id,
            CleaningPreview.status == "processing"
        ).update({"status": "failed"})
        db.commit()
        cleanup_file(preview.file_path)
        raise

    except ValueError as error:
        db.rollback()
        if cleaned_file:
            cleanup_file(cleaned_file["file_path"])
        db.query(CleaningPreview).filter(
            CleaningPreview.id == preview_id,
            CleaningPreview.status == "processing"
        ).update({"status": "failed"})
        db.commit()
        cleanup_file(preview.file_path)
        raise HTTPException(status_code=400, detail=str(error))

    except Exception:
        db.rollback()
        if cleaned_file:
            cleanup_file(cleaned_file["file_path"])
        db.query(CleaningPreview).filter(
            CleaningPreview.id == preview_id,
            CleaningPreview.status == "processing"
        ).update({"status": "failed"})
        db.commit()
        cleanup_file(preview.file_path)
        raise HTTPException(status_code=500, detail="Internal error while approving cleaning")


@router.get("/clean/history")
def get_cleaning_history(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    history = (
        db.query(CleaningHistory)
        .filter(CleaningHistory.user_id == current_user.id)
        .order_by(CleaningHistory.created_at.desc())
        .all()
    )

    return {
        "total_records": len(history),
        "history": [
            {
                "id": item.id,
                "original_filename": item.original_filename,
                "cleaned_filename": item.cleaned_filename,
                "row_count": item.row_count,
                "column_count": item.column_count,
                "created_at": item.created_at
            }
            for item in history
        ]
    }

@router.get("/clean/download/{filename}")
def download_cleaned_file(
    filename: str,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if not re.fullmatch(r"cleaned_[a-f0-9]{32}\.(csv|xlsx|json)", filename):
        raise HTTPException(status_code=400, detail="Invalid filename")

    history = (
        db.query(CleaningHistory)
        .filter(
            CleaningHistory.cleaned_filename == filename,
            CleaningHistory.user_id == current_user.id
        )
        .first()
    )

    if not history:
        raise HTTPException(status_code=404, detail="Cleaned file not found")

    file_context = materialize_file(history.cleaned_file_path)

    try:
        local_path = file_context.__enter__()
        return FileResponse(
            path=local_path,
            filename=filename,
            background=BackgroundTask(file_context.__exit__, None, None, None)
        )
    except FileNotFoundError:
        file_context.__exit__(None, None, None)
        raise HTTPException(status_code=404, detail="File not found")
    except Exception:
        file_context.__exit__(None, None, None)
        raise HTTPException(status_code=500, detail="Unable to prepare file download")


@router.post("/drift/compare")
async def compare_dataset_drift(
    reference_file: UploadFile = File(...),
    current_file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    reference_saved = None
    current_saved = None

    try:
        reference_saved = await save_dataset(reference_file, current_user.id)
        current_saved = await save_dataset(current_file, current_user.id)

        reference_df = read_stored_dataset(
            reference_saved["file_path"],
            reference_saved["file_type"]
        )

        current_df = read_stored_dataset(
            current_saved["file_path"],
            current_saved["file_type"]
        )

        result = detect_data_drift(reference_df, current_df)

        history = DriftHistory(
            user_id=current_user.id,
            reference_filename=reference_saved["filename"],
            current_filename=current_saved["filename"],
            compared_columns=result["compared_columns"],
            drift_report=result
        )

        db.add(history)
        db.commit()
        db.refresh(history)

        return {
            "message": "Data drift analysis completed successfully",
            "reference_filename": reference_saved["filename"],
            "current_filename": current_saved["filename"],
            "drift_report": result
        }

    except HTTPException:
        db.rollback()
        raise

    except ValueError as error:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(error))

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Database error while comparing datasets"
        )

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Internal error while comparing datasets"
        )

    finally:
        for saved_file in (reference_saved, current_saved):
            if saved_file:
                try:
                    delete_file(saved_file["file_path"])
                except Exception:
                    pass


@router.get("/drift/history")
def get_drift_history(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    records = (
        db.query(DriftHistory)
        .filter(DriftHistory.user_id == current_user.id)
        .order_by(DriftHistory.created_at.desc())
        .all()
    )

    return {
        "total_records": len(records),
        "history": [
            {
                "id": record.id,
                "reference_filename": record.reference_filename,
                "current_filename": record.current_filename,
                "compared_columns": record.compared_columns,
                "drift_report": record.drift_report,
                "created_at": record.created_at
            }
            for record in records
        ]
    }


@router.get("/datasets/{dataset_id}/profile")
def profile_dataset(
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    dataset = (
        db.query(Dataset)
        .filter(
            Dataset.id == dataset_id,
            Dataset.user_id == current_user.id
        )
        .first()
    )

    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")

    try:
        df = read_stored_dataset(dataset.file_path, dataset.file_type)
        columns = []

        for column in df.columns:
            series = df[column]
            missing = int(series.isnull().sum())

            item = {
                "name": str(column),
                "data_type": str(series.dtype),
                "missing_values": missing,
                "missing_percentage": round(missing / len(df) * 100, 2),
                "unique_values": int(series.nunique()),
                "sample_values": json.loads(
                    series.dropna().head(3).to_json(
                        orient="values",
                        date_format="iso"
                    )
                )
            }

            if series.dtype.kind in "iuf":
                numeric = series.dropna()
                if not numeric.empty:
                    item["numeric_statistics"] = {
                        "minimum": float(numeric.min()),
                        "maximum": float(numeric.max()),
                        "mean": round(float(numeric.mean()), 2),
                        "median": round(float(numeric.median()), 2)
                    }

            columns.append(item)

        return {
            "dataset_id": dataset.id,
            "filename": dataset.filename,
            "total_rows": len(df),
            "total_columns": len(df.columns),
            "columns": columns
        }

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.get("/datasets/{dataset_id}/quality")
def get_dataset_quality(
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    dataset = (
        db.query(Dataset)
        .filter(
            Dataset.id == dataset_id,
            Dataset.user_id == current_user.id
        )
        .first()
    )

    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")

    try:
        df = read_stored_dataset(dataset.file_path, dataset.file_type)
        report = analyze_quality(df)

        return {
            "dataset_id": dataset.id,
            "filename": dataset.filename,
            "report": report
        }

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.get("/datasets/{dataset_id}/anomalies")
def get_dataset_anomalies(
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    dataset = (
        db.query(Dataset)
        .filter(
            Dataset.id == dataset_id,
            Dataset.user_id == current_user.id
        )
        .first()
    )

    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")

    try:
        df = read_stored_dataset(dataset.file_path, dataset.file_type)
        result = detect_anomalies(df)

        return {
            "dataset_id": dataset.id,
            "filename": dataset.filename,
            "result": result
        }

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
