import re
import pandas as pd

def validate_dataset(df: pd.DataFrame):
    invalid_by_column = {}
    checked_values = 0
    invalid_values = 0

    for column in df.columns:
        name = str(column).lower()
        values = df[column].dropna()

        if values.empty:
            continue

        invalid_mask = None

        if "email" in name:
            invalid_mask = ~values.astype(str).str.fullmatch(
                r"[^@\s]+@[^@\s]+\.[^@\s]+"
            )

        elif "age" in name:
            numeric = pd.to_numeric(values, errors="coerce")
            invalid_mask = numeric.isna() | ~numeric.between(0, 120)

        elif "income" in name or "salary" in name:
            numeric = pd.to_numeric(values, errors="coerce")
            invalid_mask = numeric.isna() | (numeric < 0)

        if invalid_mask is not None:
            count = int(invalid_mask.sum())
            checked_values += len(values)
            invalid_values += count

            if count:
                invalid_by_column[str(column)] = count

    validity_score = None

    if checked_values:
        validity_score = round(
            ((checked_values - invalid_values) / checked_values) * 100, 2
        )

    return {
        "validity_score": validity_score,
        "checked_values": checked_values,
        "invalid_values": invalid_values,
        "invalid_by_column": invalid_by_column
    }
