
import json
import uuid
import zipfile
from pathlib import Path

import magic
import pandas as pd
from fastapi import UploadFile, HTTPException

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
                names = set(archive.namelist())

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


async def save_dataset(file: UploadFile):
    original_filename = Path(file.filename or "").name
    extension = Path(original_filename).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Only CSV, XLSX and JSON files are allowed"
        )

    stored_filename = f"{uuid.uuid4().hex}{extension}"
    file_path = UPLOAD_DIR / stored_filename
    total_size = 0

    try:
        with open(file_path, "wb") as output:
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

        return {
            "filename": original_filename,
            "stored_filename": stored_filename,
            "file_path": str(file_path),
            "file_type": extension.lstrip("."),
            "size_bytes": total_size
        }

    except Exception:
        file_path.unlink(missing_ok=True)
        raise

    finally:
        await file.close()


