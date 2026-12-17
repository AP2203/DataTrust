import pytest
from io import BytesIO
from pathlib import Path
from fastapi import UploadFile, HTTPException

from app.services import upload_service


@pytest.mark.anyio
async def test_rejects_unsupported_extension():
    file = UploadFile(
        filename="malware.exe",
        file=BytesIO(b"malicious content")
    )

    with pytest.raises(HTTPException) as error:
        await upload_service.save_dataset(file, user_id=1)

    assert error.value.status_code == 400


@pytest.mark.anyio
async def test_rejects_empty_file():
    file = UploadFile(
        filename="empty.json",
        file=BytesIO(b"")
    )

    with pytest.raises(HTTPException) as error:
        await upload_service.save_dataset(file, user_id=1)

    assert error.value.status_code == 400


@pytest.mark.anyio
async def test_rejects_invalid_json():
    file = UploadFile(
        filename="invalid.json",
        file=BytesIO(b"{invalid json}")
    )

    with pytest.raises(HTTPException) as error:
        await upload_service.save_dataset(file, user_id=1)

    assert error.value.status_code == 400


@pytest.mark.anyio
async def test_rejects_oversized_file(monkeypatch):
    monkeypatch.setattr(upload_service, "MAX_FILE_SIZE", 10)

    file = UploadFile(
        filename="large.json",
        file=BytesIO(b'{"data":"this is too large"}')
    )

    with pytest.raises(HTTPException) as error:
        await upload_service.save_dataset(file, user_id=1)

    assert error.value.status_code == 413


@pytest.mark.anyio
async def test_accepts_valid_json(monkeypatch, tmp_path):
    monkeypatch.setattr("app.services.storage_service.settings.STORAGE_PROVIDER", "local")
    monkeypatch.setattr(upload_service, "UPLOAD_DIR", tmp_path)

    file = UploadFile(
        filename="valid.json",
        file=BytesIO(b'[{"name":"Ansh","age":20}]')
    )

    result = await upload_service.save_dataset(file, user_id=1)

    assert result["file_type"] == "json"
    assert result["filename"] == "valid.json"
    assert Path(result["file_path"]).exists()

    Path(result["file_path"]).unlink()


@pytest.mark.anyio
async def test_accepts_valid_csv(monkeypatch, tmp_path):
    monkeypatch.setattr("app.services.storage_service.settings.STORAGE_PROVIDER", "local")
    monkeypatch.setattr(upload_service, "UPLOAD_DIR", tmp_path)

    file = UploadFile(
        filename="valid.csv",
        file=BytesIO(b"name,age\nAnsh,20\nRahul,21\n")
    )

    result = await upload_service.save_dataset(file, user_id=1)

    assert result["file_type"] == "csv"
    assert Path(result["file_path"]).exists()
    Path(result["file_path"]).unlink()


@pytest.mark.anyio
async def test_rejects_invalid_xlsx(monkeypatch, tmp_path):
    monkeypatch.setattr(upload_service, "UPLOAD_DIR", tmp_path)

    file = UploadFile(
        filename="fake.xlsx",
        file=BytesIO(b"this is not an excel file")
    )

    with pytest.raises(HTTPException) as error:
        await upload_service.save_dataset(file, user_id=1)

    assert error.value.status_code == 400
    assert list(tmp_path.iterdir()) == []


@pytest.mark.anyio
async def test_accepts_valid_xlsx(monkeypatch, tmp_path):
    monkeypatch.setattr("app.services.storage_service.settings.STORAGE_PROVIDER", "local")
    import pandas as pd

    monkeypatch.setattr(upload_service, "UPLOAD_DIR", tmp_path)

    excel_buffer = BytesIO()
    pd.DataFrame({"name": ["Ansh"], "age": [20]}).to_excel(
        excel_buffer, index=False
    )

    file = UploadFile(
        filename="valid.xlsx",
        file=BytesIO(excel_buffer.getvalue())
    )

    result = await upload_service.save_dataset(file, user_id=1)

    assert result["file_type"] == "xlsx"
    assert Path(result["file_path"]).exists()
    Path(result["file_path"]).unlink()


def test_rejects_xlsx_with_suspicious_compression(tmp_path):
    import zipfile

    fake_xlsx = tmp_path / "suspicious.xlsx"

    with zipfile.ZipFile(fake_xlsx, "w", zipfile.ZIP_DEFLATED) as archive:
        archive.writestr("[Content_Types].xml", "A" * 200_000)
        archive.writestr("xl/workbook.xml", "B" * 200_000)

    with pytest.raises(HTTPException) as error:
        upload_service.validate_file_content(fake_xlsx, ".xlsx")

    assert error.value.status_code == 400


@pytest.mark.anyio
async def test_cloudinary_cleanup_failure_preserves_original_error(
    monkeypatch, tmp_path
):
    monkeypatch.setattr(upload_service, "UPLOAD_DIR", tmp_path)

    delete_mock = pytest.MonkeyPatch()
    delete_mock.setattr(
        upload_service,
        "store_file",
        lambda path, user_id: "cloudinary://datatrust/user_1/test.json"
    )

    cleanup_mock = pytest.MonkeyPatch()
    cleanup_mock.setattr(
        upload_service,
        "delete_file",
        lambda path: (_ for _ in ()).throw(RuntimeError("Cloudinary delete failed"))
    )

    original_unlink = Path.unlink
    calls = {"count": 0}

    def fail_first_unlink(self, *args, **kwargs):
        calls["count"] += 1
        if calls["count"] == 1:
            raise OSError("Local cleanup failed")
        return original_unlink(self, *args, **kwargs)

    monkeypatch.setattr(Path, "unlink", fail_first_unlink)

    file = UploadFile(
        filename="valid.json",
        file=BytesIO(b'{"name":"Ansh"}')
    )

    try:
        with pytest.raises(OSError, match="Local cleanup failed"):
            await upload_service.save_dataset(file, user_id=1)
    finally:
        delete_mock.undo()
        cleanup_mock.undo()

    assert list(tmp_path.iterdir()) == []
