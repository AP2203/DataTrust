import json
import re
from app.models.drift_history import DriftHistory
from app.models.cleaning_history import CleaningHistory
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.dataset import Dataset
from app.core.dependencies import get_current_user
from fastapi import (
    APIRouter, UploadFile, File, Form, HTTPException, Depends
)
from fastapi import (
    APIRouter, UploadFile, File, Form, HTTPException
)
from fastapi.responses import FileResponse
from app.core.dependencies import get_current_user
from app.services.upload_service import save_dataset, UPLOAD_DIR
from app.processing.file_reader import read_dataset
from app.services.quality_service import analyze_quality
from app.services.cleaning_service import (
    preview_cleaning,
    save_cleaned_dataset
)
from app.ml.anomaly_detection import detect_anomalies
from app.services.drift_service import detect_data_drift

router = APIRouter(prefix="/api", tags=["Data Quality"])


@router.post("/analyze")
async def analyze_uploaded_dataset(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    saved_file = await save_dataset(file)

    try:
        df = read_dataset(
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

    except ValueError as error:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(error))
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

@router.post("/clean/preview")
async def clean_dataset_preview(
    file: UploadFile = File(...),
    current_user=Depends(get_current_user)
):
    saved_file = await save_dataset(file)

    try:
        df = read_dataset(saved_file["file_path"], saved_file["file_type"])
        result = preview_cleaning(df)

        preview_rows = json.loads(
            result["cleaned_df"].head(10).to_json(
                orient="records",
                date_format="iso"
            )
        )

        return {
            "message": "Cleaning preview generated successfully",
            "filename": saved_file["filename"],
            "summary": result["summary"],
            "preview_rows": preview_rows,
            "approval_required": True
        }

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

@router.post("/clean/approve")
async def approve_cleaning(
    file: UploadFile = File(...),
    approved: bool = Form(...),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if not approved:
        raise HTTPException(
            status_code=400,
            detail="Cleaning was not approved"
        )

    saved_file = await save_dataset(file)

    try:
        df = read_dataset(saved_file["file_path"], saved_file["file_type"])
        result = preview_cleaning(df)

        cleaned_file = save_cleaned_dataset(
            result["cleaned_df"],
            saved_file["file_type"]
        )
        cleaned_file = save_cleaned_dataset(
            result["cleaned_df"],
            saved_file["file_type"]
        )

        history = CleaningHistory(
            user_id=current_user.id,
            original_filename=saved_file["filename"],
            cleaned_filename=cleaned_file["filename"],
            cleaned_file_path=cleaned_file["file_path"],
            row_count=len(result["cleaned_df"]),
            column_count=len(result["cleaned_df"].columns)
        )

        db.add(history)
        db.commit()
        db.refresh(history)

        return {
            "message": "Cleaning approved successfully",
            "original_filename": saved_file["filename"],
            "cleaned_filename": cleaned_file["filename"],
            "summary": result["summary"],
            "download_url": f"/api/clean/download/{cleaned_file['filename']}"
        }

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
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
        raise HTTPException(
            status_code=404,
            detail="Cleaned file not found"
        )

    file_path = UPLOAD_DIR / filename

    if not file_path.is_file():
        raise HTTPException(status_code=404, detail="File not found")

    return FileResponse(
        path=file_path,
        filename=filename
    )


@router.post("/drift/compare")
async def compare_dataset_drift(
    reference_file: UploadFile = File(...),
    current_file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    reference_saved = await save_dataset(reference_file)
    current_saved = await save_dataset(current_file)

    try:
        reference_df = read_dataset(
            reference_saved["file_path"],
            reference_saved["file_type"]
        )

        current_df = read_dataset(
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

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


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
