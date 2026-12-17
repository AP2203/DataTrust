import json
from pathlib import Path

import pandas as pd


def read_dataset(file_path: str, file_type: str):
    extension = file_type.lower().lstrip(".")
    path = Path(file_path)

    if not path.is_file():
        raise ValueError("Dataset file not found")

    try:
        if extension == "csv":
            df = pd.read_csv(path)

        elif extension == "xlsx":
            df = pd.read_excel(path, engine="openpyxl")

        elif extension == "json":
            with open(path, "r", encoding="utf-8") as file:
                data = json.load(file)

            if not isinstance(data, (list, dict)):
                raise ValueError("JSON must contain an object or array")

            if isinstance(data, dict):
                data = [data]

            if not data:
                raise ValueError("JSON dataset is empty")

            df = pd.DataFrame(data)

        else:
            raise ValueError("Unsupported file type")

        if df.empty:
            raise ValueError("Dataset is empty")

        if len(df.columns) == 0:
            raise ValueError("Dataset has no columns")

        if not all(isinstance(column, str) for column in df.columns):
            df.columns = [str(column) for column in df.columns]

        if df.columns.duplicated().any():
            raise ValueError("Dataset contains duplicate column names")

        if any(not column.strip() for column in df.columns):
            raise ValueError("Dataset contains empty column names")

        return df

    except ValueError:
        raise

    except Exception as error:
        raise ValueError(
            f"Unable to read or validate dataset: {error}"
        ) from error
