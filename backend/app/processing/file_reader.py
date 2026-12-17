import json
from pathlib import Path

import pandas as pd

MAX_ROWS = 100_000
MAX_COLUMNS = 500


def read_dataset(file_path: str, file_type: str):
    extension = file_type.lower().lstrip(".")
    path = Path(file_path)

    if not path.is_file():
        raise ValueError("Dataset file not found")

    try:
        if extension == "csv":
            df = pd.read_csv(path, nrows=MAX_ROWS + 1)

        elif extension == "xlsx":
            df = pd.read_excel(path, engine="openpyxl", nrows=MAX_ROWS + 1)

        elif extension == "json":
            with open(path, "r", encoding="utf-8") as file:
                data = json.load(file)

            if not isinstance(data, (list, dict)):
                raise ValueError("JSON must contain an object or array")

            if isinstance(data, dict):
                if len(data) > MAX_COLUMNS:
                    raise ValueError("Dataset exceeds 500 columns")
                data = [data]

            if not data:
                raise ValueError("JSON dataset is empty")

            if len(data) > MAX_ROWS:
                raise ValueError("Dataset exceeds 100000 rows")

            if isinstance(data, list):
                json_columns = set()
                for row in data:
                    if isinstance(row, dict):
                        json_columns.update(row.keys())
                        if len(json_columns) > MAX_COLUMNS:
                            raise ValueError("Dataset exceeds 500 columns")

            df = pd.DataFrame(data)

        else:
            raise ValueError("Unsupported file type")

        if df.empty:
            raise ValueError("Dataset is empty")

        if len(df) > MAX_ROWS:
            raise ValueError("Dataset exceeds 100000 rows")

        if len(df.columns) > MAX_COLUMNS:
            raise ValueError("Dataset exceeds 500 columns")

        if len(df.columns) == 0:
            raise ValueError("Dataset has no columns")

        if not all(isinstance(column, str) for column in df.columns):
            df.columns = [str(column) for column in df.columns]

        if df.columns.duplicated().any():
            raise ValueError("Dataset contains duplicate column names")

        if any(not column.strip() for column in df.columns):
            raise ValueError("Dataset contains empty column names")

        return df

    except json.JSONDecodeError:
        raise ValueError(
            "Unable to read or validate dataset. Please check the file format and content."
        ) from None

    except ValueError:
        raise

    except Exception as error:
        raise ValueError(
            "Unable to read or validate dataset. Please check the file format and content."
        ) from error
