import pandas as pd
from sklearn.ensemble import IsolationForest

def detect_anomalies(df: pd.DataFrame):
    numeric_df = df.select_dtypes(include="number").copy()

    numeric_df = numeric_df.dropna(axis=1, how="all")

    if len(numeric_df) < 10 or numeric_df.empty:
        return {
            "available": False,
            "message": "At least 10 rows and one numeric column are required",
            "anomaly_count": 0,
            "anomaly_rows": []
        }

    numeric_df = numeric_df.fillna(numeric_df.median())

    model = IsolationForest(
        n_estimators=100,
        contamination="auto",
        random_state=42
    )

    predictions = model.fit_predict(numeric_df)
    anomaly_positions = [
        i for i, prediction in enumerate(predictions)
        if prediction == -1
    ]

    return {
        "available": True,
        "model": "Isolation Forest",
        "anomaly_count": len(anomaly_positions),
        "anomaly_rows": [
            int(numeric_df.index[i]) for i in anomaly_positions
        ]
    }
