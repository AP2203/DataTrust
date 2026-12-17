import os
import tempfile
import uuid
from contextlib import contextmanager
from pathlib import Path
from urllib.request import urlopen

import cloudinary
import cloudinary.uploader
import cloudinary.utils

from app.core.config import settings


CLOUDINARY_PREFIX = "cloudinary://"


def is_cloudinary_path(file_path: str) -> bool:
    return file_path.startswith(CLOUDINARY_PREFIX)


def configure_cloudinary():
    if not all([
        settings.CLOUDINARY_CLOUD_NAME,
        settings.CLOUDINARY_API_KEY,
        settings.CLOUDINARY_API_SECRET
    ]):
        raise RuntimeError("Cloudinary credentials are not configured")

    cloudinary.config(
        cloud_name=settings.CLOUDINARY_CLOUD_NAME,
        api_key=settings.CLOUDINARY_API_KEY,
        api_secret=settings.CLOUDINARY_API_SECRET,
        secure=True
    )


def store_file(file_path: str, user_id: int) -> str:
    if settings.STORAGE_PROVIDER == "local":
        return str(file_path)

    if settings.STORAGE_PROVIDER != "cloudinary":
        raise RuntimeError("Unsupported storage provider")

    configure_cloudinary()

    source = Path(file_path)
    public_id = (
        f"datatrust/user_{user_id}/"
        f"{uuid.uuid4().hex}{source.suffix.lower()}"
    )

    result = cloudinary.uploader.upload(
        str(source),
        resource_type="raw",
        type="authenticated",
        public_id=public_id,
        overwrite=False,
        use_filename=False
    )

    return CLOUDINARY_PREFIX + result["public_id"]


@contextmanager
def materialize_file(file_path: str):
    if not is_cloudinary_path(file_path):
        local_path = Path(file_path)

        if not local_path.is_file():
            raise FileNotFoundError("Stored file not found")

        yield str(local_path)
        return

    configure_cloudinary()

    public_id = file_path[len(CLOUDINARY_PREFIX):]
    extension = Path(public_id).suffix.lstrip(".")

    if not extension:
        raise ValueError("Cloudinary file extension is missing")

    url = cloudinary.utils.private_download_url(
        public_id,
        extension,
        resource_type="raw",
        type="authenticated",
        attachment=True
    )

    temporary_path = None

    try:
        with tempfile.NamedTemporaryFile(
            suffix=f".{extension}",
            delete=False
        ) as temporary_file:
            temporary_path = temporary_file.name

            with urlopen(url, timeout=60) as response:
                while True:
                    chunk = response.read(1024 * 1024)
                    if not chunk:
                        break
                    temporary_file.write(chunk)

        yield temporary_path

    finally:
        if temporary_path:
            Path(temporary_path).unlink(missing_ok=True)


def delete_file(file_path: str) -> None:
    if is_cloudinary_path(file_path):
        configure_cloudinary()

        public_id = file_path[len(CLOUDINARY_PREFIX):]

        cloudinary.uploader.destroy(
            public_id,
            resource_type="raw",
            type="authenticated",
            invalidate=True
        )
    else:
        Path(file_path).unlink(missing_ok=True)
