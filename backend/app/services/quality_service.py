import pandas as pd
from app.services.validation_service import validate_dataset

def analyze_quality(df: pd.DataFrame):
    total_rows, total_columns = df.shape
    total_cells = total_rows * total_columns

    if total_cells == 0:
        raise ValueError("Dataset contains no data")

    missing_cells = int(df.isnull().sum().sum())
    duplicate_rows = int(df.duplicated().sum())

    completeness = round(
        ((total_cells - missing_cells) / total_cells) * 100, 2
    )

    uniqueness = round(
        ((total_rows - duplicate_rows) / total_rows) * 100, 2
    )

    validation = validate_dataset(df)

    missing_by_column = {
        str(column): int(count)
        for column, count in df.isnull().sum().items()
        if count > 0
    }

    # Normalize weights across dimensions that are measured.
    scores = [
        (completeness, 25),
        (uniqueness, 15)
    ]

    if validation["validity_score"] is not None:
        scores.append((validation["validity_score"], 15))

    overall_score = round(
        sum(score * weight for score, weight in scores)
        / sum(weight for score, weight in scores), 2
    )

    if overall_score >= 90:
        quality_status = "Excellent"
    elif overall_score >= 75:
        quality_status = "Good"
    elif overall_score >= 50:
        quality_status = "Needs Improvement"
    else:
        quality_status = "Poor"

    return {
        "total_rows": total_rows,
        "total_columns": total_columns,
        "total_cells": total_cells,
        "missing_cells": missing_cells,
        "duplicate_rows": duplicate_rows,
        "completeness_score": completeness,
        "uniqueness_score": uniqueness,
        "accuracy_score": None,
        "consistency_score": None,
        "validity_score": validation["validity_score"],
        "checked_values": validation["checked_values"],
        "invalid_values": validation["invalid_values"],
        "invalid_by_column": validation["invalid_by_column"],
        "overall_score": overall_score,
        "quality_status": quality_status,
        "missing_by_column": missing_by_column
    }
