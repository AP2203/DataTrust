import pandas as pd

def preview_cleaning(df: pd.DataFrame):
    cleaned_df = df.copy(deep=True)

    original_rows = len(cleaned_df)

    # Remove duplicate rows
    cleaned_df = cleaned_df.drop_duplicates().copy()
    duplicates_removed = original_rows - len(cleaned_df)

    # Fill missing values
    filled_by_column = {}

    for column in cleaned_df.columns:
        missing_count = int(cleaned_df[column].isna().sum())

        if missing_count == 0:
            continue

        if pd.api.types.is_numeric_dtype(cleaned_df[column]):
            fill_value = cleaned_df[column].median()
        else:
            mode_values = cleaned_df[column].mode(dropna=True)
            fill_value = mode_values.iloc[0] if not mode_values.empty else None

        if fill_value is not None and pd.notna(fill_value):
            cleaned_df[column] = cleaned_df[column].fillna(fill_value)
            filled_by_column[str(column)] = missing_count

    return {
        "cleaned_df": cleaned_df,
        "summary": {
            "original_rows": original_rows,
            "cleaned_rows": len(cleaned_df),
            "duplicates_removed": duplicates_removed,
            "missing_values_filled": sum(filled_by_column.values()),
            "filled_by_column": filled_by_column,
            "remaining_missing_values": int(cleaned_df.isna().sum().sum())
        }
    }


def save_cleaned_dataset(df: pd.DataFrame, file_type: str, user_id: int):
    import os
    import uuid

    from app.services.upload_service import UPLOAD_DIR
    from app.services.storage_service import store_file

    file_type = file_type.lower()

    if file_type not in {"csv", "xlsx", "json"}:
        raise ValueError("Unsupported file type")

    filename = f"cleaned_{uuid.uuid4().hex}.{file_type}"
    output_path = UPLOAD_DIR / filename

    file_descriptor = os.open(
        output_path,
        os.O_WRONLY | os.O_CREAT | os.O_EXCL,
        0o600
    )
    os.close(file_descriptor)

    try:
        if file_type == "csv":
            df.to_csv(output_path, index=False)
        elif file_type == "xlsx":
            df.to_excel(output_path, index=False)
        else:
            df.to_json(output_path, orient="records", indent=2, date_format="iso")

    except Exception:
        output_path.unlink(missing_ok=True)
        raise

    try:
        storage_path = store_file(str(output_path), user_id)

        if storage_path.startswith("cloudinary://"):
            output_path.unlink(missing_ok=True)

        return {
            "filename": filename,
            "file_path": storage_path
        }
    except Exception:
        output_path.unlink(missing_ok=True)
        raise
