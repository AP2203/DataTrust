import numpy as np
import pandas as pd


def calculate_psi(reference, current, bins=10):
    reference = pd.to_numeric(reference, errors="coerce").dropna()
    current = pd.to_numeric(current, errors="coerce").dropna()

    if reference.empty or current.empty:
        return None

    if reference.nunique() <= 1:
        return 0.0 if current.nunique() <= 1 and reference.iloc[0] == current.iloc[0] else 1.0

    edges = np.unique(
        np.quantile(reference, np.linspace(0, 1, bins + 1))
    )

    if len(edges) < 2:
        return None

    edges[0] = -np.inf
    edges[-1] = np.inf

    ref_counts = np.histogram(reference, bins=edges)[0]
    cur_counts = np.histogram(current, bins=edges)[0]

    epsilon = 0.0001

    ref_pct = (ref_counts + epsilon) / (
        len(reference) + epsilon * len(ref_counts)
    )
    cur_pct = (cur_counts + epsilon) / (
        len(current) + epsilon * len(cur_counts)
    )

    psi = np.sum(
        (cur_pct - ref_pct) * np.log(cur_pct / ref_pct)
    )

    return round(float(psi), 4)


def calculate_categorical_drift(reference, current):
    reference = reference.fillna("__MISSING__").astype(str)
    current = current.fillna("__MISSING__").astype(str)

    if reference.empty or current.empty:
        return None

    categories = set(reference.unique()) | set(current.unique())

    ref_dist = reference.value_counts(normalize=True)
    cur_dist = current.value_counts(normalize=True)

    distance = sum(
        abs(ref_dist.get(category, 0) - cur_dist.get(category, 0))
        for category in categories
    ) / 2

    return round(float(distance), 4)


def drift_status(score, method):
    if score is None:
        return "Unavailable"

    if method == "PSI":
        if score < 0.10:
            return "Low"
        elif score < 0.25:
            return "Moderate"
        return "High"

    if score < 0.10:
        return "Low"
    elif score < 0.25:
        return "Moderate"
    return "High"


def detect_data_drift(reference_df, current_df):
    if reference_df.empty or current_df.empty:
        raise ValueError("Both datasets must contain data")

    common_columns = [
        col for col in reference_df.columns
        if col in current_df.columns
    ]

    if not common_columns:
        raise ValueError("No common columns found between datasets")

    results = {}

    for column in common_columns:
        reference = reference_df[column]
        current = current_df[column]

        if (
            pd.api.types.is_numeric_dtype(reference)
            and pd.api.types.is_numeric_dtype(current)
        ):
            method = "PSI"
            score = calculate_psi(reference, current)
        else:
            method = "Total Variation Distance"
            score = calculate_categorical_drift(reference, current)

        missing_delta = float(round(
            abs(reference.isna().mean() - current.isna().mean()),
            4
        ))

        results[str(column)] = {
            "method": method,
            "drift_score": score,
            "drift_status": drift_status(score, method),
            "missing_rate_change": missing_delta
        }

    return {
        "reference_rows": len(reference_df),
        "current_rows": len(current_df),
        "compared_columns": len(common_columns),
        "reference_only_columns": [
            str(col) for col in reference_df.columns
            if col not in current_df.columns
        ],
        "current_only_columns": [
            str(col) for col in current_df.columns
            if col not in reference_df.columns
        ],
        "column_results": results
    }
