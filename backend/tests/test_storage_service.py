from pathlib import Path
from contextlib import contextmanager
from unittest.mock import MagicMock

import pytest

from app.services import storage_service as storage


def test_local_storage_fallback(monkeypatch, tmp_path):
    source = tmp_path / "sample.csv"
    source.write_text("name,age\nAnsh,20\n")

    monkeypatch.setattr(storage.settings, "STORAGE_PROVIDER", "local")

    result = storage.store_file(str(source), user_id=1)

    assert result == str(source)
    assert Path(result).exists()


def test_cloudinary_upload(monkeypatch, tmp_path):
    source = tmp_path / "sample.csv"
    source.write_text("name,age\nAnsh,20\n")

    monkeypatch.setattr(storage.settings, "STORAGE_PROVIDER", "cloudinary")
    monkeypatch.setattr(storage, "configure_cloudinary", lambda: None)

    upload_mock = MagicMock(return_value={
        "public_id": "datatrust/user_1/sample.csv"
    })
    monkeypatch.setattr(storage.cloudinary.uploader, "upload", upload_mock)

    result = storage.store_file(str(source), user_id=1)

    assert result == "cloudinary://datatrust/user_1/sample.csv"
    upload_mock.assert_called_once()

    options = upload_mock.call_args.kwargs
    assert options["resource_type"] == "raw"
    assert options["type"] == "authenticated"


def test_cloudinary_upload_requires_credentials(monkeypatch):
    monkeypatch.setattr(storage.settings, "CLOUDINARY_CLOUD_NAME", None)
    monkeypatch.setattr(storage.settings, "CLOUDINARY_API_KEY", None)
    monkeypatch.setattr(storage.settings, "CLOUDINARY_API_SECRET", None)

    with pytest.raises(RuntimeError, match="credentials"):
        storage.configure_cloudinary()


def test_local_materialize_file(tmp_path):
    source = tmp_path / "sample.json"
    source.write_text('{"name":"Ansh"}')

    with storage.materialize_file(str(source)) as local_path:
        assert Path(local_path).read_text() == '{"name":"Ansh"}'
        assert local_path == str(source)


def test_missing_local_file():
    with pytest.raises(FileNotFoundError):
        with storage.materialize_file("uploads/missing.csv"):
            pass


def test_cloudinary_materialize_file(monkeypatch):
    monkeypatch.setattr(storage, "configure_cloudinary", lambda: None)
    monkeypatch.setattr(
        storage.cloudinary.utils,
        "private_download_url",
        lambda *args, **kwargs: "https://example.com/private.csv"
    )

    class FakeResponse:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            pass

        def read(self, size=-1):
            if hasattr(self, "sent"):
                return b""
            self.sent = True
            return b"name,age\nAnsh,20\n"

    monkeypatch.setattr(
        storage,
        "urlopen",
        lambda *args, **kwargs: FakeResponse()
    )

    with storage.materialize_file("cloudinary://datatrust/user_1/sample.csv") as path:
        assert Path(path).read_text() == "name,age\nAnsh,20\n"
        assert Path(path).exists()

        temporary_path = path

    assert not Path(temporary_path).exists()


def test_cloudinary_delete(monkeypatch):
    monkeypatch.setattr(storage, "configure_cloudinary", lambda: None)

    destroy_mock = MagicMock(return_value={"result": "ok"})
    monkeypatch.setattr(storage.cloudinary.uploader, "destroy", destroy_mock)

    storage.delete_file("cloudinary://datatrust/user_1/sample.csv")

    destroy_mock.assert_called_once_with(
        "datatrust/user_1/sample.csv",
        resource_type="raw",
        type="authenticated",
        invalidate=True
    )


def test_local_delete(tmp_path):
    source = tmp_path / "sample.csv"
    source.write_text("test")

    storage.delete_file(str(source))

    assert not source.exists()


def test_unsupported_storage_provider(monkeypatch, tmp_path):
    source = tmp_path / "sample.csv"
    source.write_text("test")

    monkeypatch.setattr(storage.settings, "STORAGE_PROVIDER", "invalid")

    with pytest.raises(RuntimeError, match="Unsupported storage provider"):
        storage.store_file(str(source), user_id=1)
