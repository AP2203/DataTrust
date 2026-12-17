
import json
import os
import uuid
import zipfile
from pathlib import Path

import magic
import pandas as pd
from fastapi import UploadFile, HTTPException
from app.services.storage_service import store_file, delete_file

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_EXTENSIONS = {".csv", ".xlsx", ".json"}
MAX_FILE_SIZE = 20 * 1024 * 1024
CHUNK_SIZE = 1024 * 1024


def validate_file_content(file_path: Path, extension: str):
    try:
        if extension == ".xlsx":
            if not zipfile.is_zipfile(file_path):
                raise ValueError("Invalid Excel file")

            with zipfile.ZipFile(file_path) as archive:
                entries = archive.infolist()

                if len(entries) > 100:
                    raise ValueError("Excel archive contains too many files")

                total_uncompressed = sum(item.file_size for item in entries)

                if total_uncompressed > 100 * 1024 * 1024:
                    raise ValueError("Excel archive expands beyond 100 MB")

                for item in entries:
                    if item.file_size > 50 * 1024 * 1024:
                        raise ValueError("Excel archive contains an oversized file")

                    if item.file_size > 0 and item.compress_size == 0:
                        raise ValueError("Invalid Excel compression")

                    if item.compress_size > 0 and item.file_size / item.compress_size > 100:
                        raise ValueError("Suspicious Excel compression ratio")

                names = {item.filename for item in entries}

                if not {
                    "[Content_Types].xml",
                    "xl/workbook.xml"
                }.issubset(names):
                    raise ValueError("Invalid Excel structure")

        elif extension == ".json":
            with open(file_path, "r", encoding="utf-8-sig") as file:
                data = json.load(file)

            if not isinstance(data, (dict, list)):
                raise ValueError("JSON must contain an object or array")

        elif extension == ".csv":
            mime_type = magic.from_file(str(file_path), mime=True)

            if not (
                mime_type.startswith("text/")
                or mime_type == "application/csv"
            ):
                raise ValueError("Invalid CSV file content")

            pd.read_csv(file_path, nrows=5)

    except (ValueError, UnicodeError, json.JSONDecodeError,
            zipfile.BadZipFile, pd.errors.ParserError) as error:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid {extension.lstrip('.').upper()} file: {error}"
        )


async def save_dataset(file: UploadFile, user_id: int):
    original_filename = Path(file.filename or "").name
    extension = Path(original_filename).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Only CSV, XLSX and JSON files are allowed"
        )

    stored_filename = f"{uuid.uuid4().hex}{extension}"
    file_path = UPLOAD_DIR / stored_filename
    storage_path = None
    total_size = 0

    try:
        file_descriptor = os.open(
            file_path,
            os.O_WRONLY | os.O_CREAT | os.O_EXCL,
            0o600
        )

        with os.fdopen(file_descriptor, "wb") as output:
            while True:
                chunk = await file.read(CHUNK_SIZE)

                if not chunk:
                    break

                total_size += len(chunk)

                if total_size > MAX_FILE_SIZE:
                    raise HTTPException(
                        status_code=413,
                        detail="File exceeds 20 MB limit"
                    )

                output.write(chunk)

        if total_size == 0:
            raise HTTPException(
                status_code=400,
                detail="File is empty"
            )

        validate_file_content(file_path, extension)

        storage_path = store_file(str(file_path), user_id)

        if storage_path.startswith("cloudinary://"):
            file_path.unlink(missing_ok=True)

        return {
            "filename": original_filename,
            "stored_filename": stored_filename,
            "file_path": storage_path,
            "file_type": extension.lstrip("."),
            "size_bytes": total_size
        }

    except Exception:
        if storage_path and storage_path.startswith("cloudinary://"):
            try:
                delete_file(storage_path)
            except Exception:
                pass

        file_path.unlink(missing_ok=True)
        raise

    finally:
        await file.close()
