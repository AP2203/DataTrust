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


def save_cleaned_dataset(df: pd.DataFrame, file_type: str):
    import uuid
    from pathlib import Path

    from app.services.upload_service import UPLOAD_DIR

    file_type = file_type.lower()
    filename = f"cleaned_{uuid.uuid4().hex}.{file_type}"
    output_path = UPLOAD_DIR / filename

    if file_type == "csv":
        df.to_csv(output_path, index=False)

    elif file_type == "xlsx":
        df.to_excel(output_path, index=False)

    elif file_type == "json":
        df.to_json(output_path, orient="records", indent=2, date_format="iso")

    else:
        raise ValueError("Unsupported file type")

    return {
        "filename": filename,
        "file_path": str(output_path)
    }
