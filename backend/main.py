from pathlib import Path
from typing import Any, Dict, List
import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

try:
    from xgboost import XGBRegressor
except Exception:
    XGBRegressor = None

app = FastAPI(
    title="VIZORA Backend API",
    description="Pandas Excel dataset processor & experimental ML API by NEXORA INNOVATION TEAM",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATASETS_DIR = Path(__file__).parent / "datasets"
MODELS_DIR = Path(__file__).parent / "models"


def inspect_excel_file(path: Path) -> Dict[str, Any]:
    df = pd.read_excel(path)
    missing = {col: int(df[col].isna().sum()) for col in df.columns}
    duplicates = int(df.duplicated().sum())
    dtypes = {col: str(dtype) for col, dtype in df.dtypes.items()}
    return {
        "filename": path.name,
        "rows": int(len(df)),
        "columns": int(len(df.columns)),
        "column_names": list(df.columns),
        "dtypes": dtypes,
        "missing_values": missing,
        "duplicate_rows": duplicates,
        "preview": df.head(10).replace({np.nan: None}).to_dict(orient="records"),
    }


@app.get("/health")
def health() -> Dict[str, str]:
    return {"status": "ok", "service": "vizora-fastapi"}


@app.get("/datasets")
def list_datasets() -> Dict[str, Any]:
    if not DATASETS_DIR.exists():
        return {"files": [], "message": "No Excel files placed in backend/datasets yet."}
    files = sorted(list(DATASETS_DIR.glob("*.xlsx")) + list(DATASETS_DIR.glob("*.xls")))
    return {"files": [inspect_excel_file(p) for p in files[:3]]}


@app.post("/datasets/inspect")
async def upload_and_inspect(file: UploadFile = File(...)) -> Dict[str, Any]:
    if not file.filename or not file.filename.lower().endswith((".xlsx", ".xls", ".csv")):
        raise HTTPException(status_code=400, detail="Only .xlsx, .xls, or .csv files are supported.")
    content = await file.read()
    from io import BytesIO
    buf = BytesIO(content)
    df = pd.read_csv(buf) if file.filename.lower().endswith(".csv") else pd.read_excel(buf)
    missing = {col: int(df[col].isna().sum()) for col in df.columns}
    return {
        "filename": file.filename,
        "rows": int(len(df)),
        "columns": int(len(df.columns)),
        "dtypes": {c: str(dt) for c, dt in df.dtypes.items()},
        "missing_values": missing,
        "duplicate_rows": int(df.duplicated().sum()),
        "preview": df.head(12).replace({np.nan: None}).to_dict(orient="records"),
    }


@app.get("/ml/status")
def ml_status() -> Dict[str, Any]:
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    artifacts = [p.name for p in MODELS_DIR.iterdir() if p.suffix in {".joblib", ".pkl"}]
    return {
        "saved_models": artifacts,
        "xgboost_available": XGBRegressor is not None,
    }


@app.post("/ml/train-pm25")
def train_experimental_pm25(records: List[Dict[str, Any]]) -> Dict[str, Any]:
    if len(records) < 20:
        raise HTTPException(status_code=400, detail="Provide at least 20 hourly records containing pm25.")
    df = pd.DataFrame(records).dropna(subset=["pm25"])
    if len(df) < 20:
        raise HTTPException(status_code=400, detail="Not enough non-null pm25 rows.")
    df["lag1"] = df["pm25"].shift(1)
    df["lag2"] = df["pm25"].shift(2)
    df = df.dropna(subset=["lag1", "lag2"])
    features = [c for c in ["lag1", "lag2", "pm10", "humidity", "windSpeed", "temperature"] if c in df.columns]
    X = df[features].fillna(df[features].median())
    y = df["pm25"].values

    split = max(10, int(len(df) * 0.75))
    X_train, X_test = X.iloc[:split], X.iloc[split:]
    y_train, y_test = y[:split], y[split:]

    results = []
    rf = RandomForestRegressor(n_estimators=120, random_state=42)
    rf.fit(X_train, y_train)
    rf_pred = rf.predict(X_test)
    results.append({
        "model": "Random Forest",
        "mae": round(float(mean_absolute_error(y_test, rf_pred)), 2),
        "rmse": round(float(np.sqrt(mean_squared_error(y_test, rf_pred))), 2),
        "r2": round(float(r2_score(y_test, rf_pred)), 3),
        "experimental": True,
    })

    if XGBRegressor is not None:
        xgb = XGBRegressor(n_estimators=120, learning_rate=0.08, max_depth=4, random_state=42)
        xgb.fit(X_train, y_train)
        xgb_pred = xgb.predict(X_test)
        results.append({
            "model": "XGBoost",
            "mae": round(float(mean_absolute_error(y_test, xgb_pred)), 2),
            "rmse": round(float(np.sqrt(mean_squared_error(y_test, xgb_pred))), 2),
            "r2": round(float(r2_score(y_test, xgb_pred)), 3),
            "experimental": True,
        })

    return {"features_used": features, "results": results}
