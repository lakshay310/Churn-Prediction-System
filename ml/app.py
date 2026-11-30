"""
app.py
------
FastAPI ML service for the Customer Churn Prediction System.

Endpoints:
  GET  /health          — Check if the service is running
  GET  /model-info      — Return model metadata and evaluation metrics
  POST /predict         — Predict churn for a single customer
  POST /predict/bulk    — Predict churn for multiple customers at once

Run with:
  uvicorn app:app --reload --port 8000

Then open Swagger docs at:
  http://localhost:8000/docs
"""

import os
import sys
import json
import joblib
import traceback
import numpy as np
import pandas as pd
from fastapi            import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic           import BaseModel, Field
from typing             import List, Optional, Any

# ── Paths ─────────────────────────────────────────────────────────────────────
BASE_DIR      = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH    = os.path.join(BASE_DIR, "model", "churn_model.pkl")
METADATA_PATH = os.path.join(BASE_DIR, "model", "model_metadata.json")

sys.path.insert(0, BASE_DIR)
from model.preprocessing import (
    NUMERICAL_FEATURES,
    CATEGORICAL_FEATURES,
    ALL_NUMERICAL_FEATURES,
    TelcoFeatureEngineer,
)
from model.retention_engine import RetentionEngine

# -- Load model at startup ------------------------------------------------------
model            = None
retention_engine = None
model_metadata   = {}

try:
    model = joblib.load(MODEL_PATH)
    print(f"  [OK] Churn model loaded from {MODEL_PATH}")
    retention_engine = RetentionEngine(model)
    print(f"  [OK] Prescriptive ML Retention Engine initialized (100% offline, zero API keys)")
except FileNotFoundError:
    print(f"  [WARN] Model not found at {MODEL_PATH}")
    print(f"         Run:  python model/train_model.py   to train and save the model first.")

try:
    with open(METADATA_PATH, "r") as f:
        model_metadata = json.load(f)
    print(f"  [OK] Metadata loaded from {METADATA_PATH}")
except FileNotFoundError:
    print(f"  [WARN] Metadata not found. Train the model first.")


# -- FastAPI app ----------------------------------------------------------------
app = FastAPI(
    title       ="Customer Churn Prediction ML Service",
    description ="Logistic Regression API for predicting telecom customer churn.",
    version     ="1.0.0",
    docs_url    ="/docs",
    redoc_url   ="/redoc",
)

# Allow CORS so the Node.js backend (localhost:5000) can call this service
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ══════════════════════════════════════════════════════════════════════════════
# Pydantic schemas — define the exact shape of request/response JSON
# ══════════════════════════════════════════════════════════════════════════════

class CustomerInput(BaseModel):
    """
    One customer record. All fields match what the Node.js backend sends
    (snake_case). We map them to the original dataset column names internally.
    """
    customer_id:       Optional[str]   = Field(None,  example="7590-VHVEG")
    gender:            Optional[str]   = Field(None,  example="Female")
    senior_citizen:    Optional[int]   = Field(0,     example=0)
    partner:           Optional[str]   = Field(None,  example="Yes")
    dependents:        Optional[str]   = Field(None,  example="No")
    tenure:            Optional[float] = Field(0,     example=1)
    phone_service:     Optional[str]   = Field(None,  example="No")
    multiple_lines:    Optional[str]   = Field(None,  example="No phone service")
    internet_service:  Optional[str]   = Field(None,  example="DSL")
    online_security:   Optional[str]   = Field(None,  example="No")
    online_backup:     Optional[str]   = Field(None,  example="Yes")
    device_protection: Optional[str]   = Field(None,  example="No")
    tech_support:      Optional[str]   = Field(None,  example="No")
    streaming_tv:      Optional[str]   = Field(None,  example="No")
    streaming_movies:  Optional[str]   = Field(None,  example="No")
    contract:          Optional[str]   = Field(None,  example="Month-to-month")
    paperless_billing: Optional[str]   = Field(None,  example="Yes")
    payment_method:    Optional[str]   = Field(None,  example="Electronic check")
    monthly_charges:   Optional[float] = Field(0.0,   example=29.85)
    total_charges:     Optional[float] = Field(0.0,   example=29.85)


class SinglePredictRequest(BaseModel):
    customer: CustomerInput


class BulkPredictRequest(BaseModel):
    customers: List[CustomerInput]


# ══════════════════════════════════════════════════════════════════════════════
# Helper functions
# ══════════════════════════════════════════════════════════════════════════════

def customer_to_dataframe(customer: CustomerInput) -> pd.DataFrame:
    """
    Convert a CustomerInput Pydantic object into a one-row DataFrame
    with the same column names that the model was trained on.

    The rename dict maps snake_case API names → original dataset column names.
    """
    rename_map = {
        "senior_citizen":    "SeniorCitizen",
        "phone_service":     "PhoneService",
        "multiple_lines":    "MultipleLines",
        "internet_service":  "InternetService",
        "online_security":   "OnlineSecurity",
        "online_backup":     "OnlineBackup",
        "device_protection": "DeviceProtection",
        "tech_support":      "TechSupport",
        "streaming_tv":      "StreamingTV",
        "streaming_movies":  "StreamingMovies",
        "paperless_billing": "PaperlessBilling",
        "payment_method":    "PaymentMethod",
        "monthly_charges":   "MonthlyCharges",
        "total_charges":     "TotalCharges",
        # These match already: gender, Partner, Dependents, tenure, Contract
        "partner":    "Partner",
        "dependents": "Dependents",
        "contract":   "Contract",
    }

    raw = customer.model_dump(exclude={"customer_id"})

    row = {}
    for api_key, value in raw.items():
        # Translate to the dataset column name
        dataset_key = rename_map.get(api_key, api_key)
        row[dataset_key] = value

    return pd.DataFrame([row])


def derive_risk_level(probability: float) -> str:
    """
    Convert a raw churn probability into a business risk tier.

      0.00 – 0.3999  →  LOW
      0.40 – 0.6999  →  MEDIUM
      0.70 – 1.00    →  HIGH
    """
    if probability >= 0.70:
        return "HIGH"
    elif probability >= 0.40:
        return "MEDIUM"
    else:
        return "LOW"


# Friendly display names for raw feature names coming out of the pipeline
_FEATURE_LABELS = {
    "SeniorCitizen":     "Senior citizen status",
    "tenure":            "Tenure (months)",
    "MonthlyCharges":    "Monthly billing amount",
    "TotalCharges":      "Total accumulated charges",
    "billing_ratio":     "Billing consistency ratio",
    "avg_monthly_charges": "Average historical monthly charge",
    "charge_increase":   "Recent monthly bill increase",
    "tenure_years":      "Tenure duration (years)",
    "is_new_customer":   "First 6 months onboarding stage",
    "is_long_tenure":    "Long-term customer loyalty",
    "streaming_count":   "Active streaming services",
    "security_support_count": "Security & technical support coverage",
    "total_addon_services": "Total addon services enrolled",
    "has_internet":      "Active broadband internet",
    "is_fiber_optic":    "Fiber optic service line",
    "is_month_to_month": "Month-to-month flexible contract",
    "is_electronic_check": "Electronic check payment method",
    "is_single_senior":  "Senior citizen living alone",
    "gender_Male":       "Gender: Male",
    "gender_Female":     "Gender: Female",
    "Partner_Yes":       "Has a partner",
    "Partner_No":        "No partner",
    "Dependents_Yes":    "Has dependents",
    "Dependents_No":     "No dependents",
    "PhoneService_Yes":  "Has phone service",
    "PhoneService_No":   "No phone service",
    "MultipleLines_Yes": "Multiple phone lines",
    "InternetService_Fiber optic": "Fiber optic internet",
    "InternetService_DSL":         "DSL internet",
    "InternetService_No":          "No internet service",
    "OnlineSecurity_Yes":  "Active online security",
    "OnlineSecurity_No":   "No online security protection",
    "OnlineBackup_Yes":    "Active online backup",
    "DeviceProtection_Yes":"Device protection plan",
    "TechSupport_Yes":    "Dedicated tech support",
    "TechSupport_No":     "No tech support package",
    "StreamingTV_Yes":    "Streaming TV package",
    "StreamingMovies_Yes":"Streaming movies package",
    "Contract_Month-to-month": "Month-to-month contract",
    "Contract_One year":       "One-year contract",
    "Contract_Two year":       "Two-year contract",
    "PaperlessBilling_Yes":    "Paperless billing",
    "PaymentMethod_Electronic check": "Electronic check payments",
    "PaymentMethod_Mailed check":     "Mailed check payments",
    "PaymentMethod_Bank transfer (automatic)": "Automatic bank transfer",
    "PaymentMethod_Credit card (automatic)":   "Automatic credit card payment",
}


def get_important_factors(df: pd.DataFrame, top_n: int = 5) -> list:
    """
    Derive human-readable explainability factors from the fitted pipeline's
    coefficients and the preprocessed feature values for one customer.
    """
    if model is None:
        return []

    try:
        # Named pipeline steps: feature_engineer -> preprocessor -> classifier
        if hasattr(model, "named_steps"):
            feat_eng = model.named_steps.get("feature_engineer")
            preproc  = model.named_steps.get("preprocessor")
            clf      = model.named_steps.get("classifier")

            df_trans = feat_eng.transform(df) if feat_eng else df
            X_trans  = preproc.transform(df_trans) if preproc else df_trans

            cat_encoder = preproc.named_transformers_["categorical"].named_steps["encoder"]
            cat_features = cat_encoder.get_feature_names_out(CATEGORICAL_FEATURES).tolist()
            feature_names = ALL_NUMERICAL_FEATURES + cat_features
        else:
            clf = model[-1]
            preproc = model[:-1]
            X_trans = preproc.transform(df)
            feature_names = None

        if hasattr(clf, "coef_"):
            coefs = clf.coef_[0]
        elif hasattr(clf, "feature_importances_"):
            coefs = clf.feature_importances_
        else:
            return []

        if hasattr(X_trans, "toarray"):
            feature_values = X_trans.toarray()[0]
        else:
            feature_values = np.array(X_trans)[0]

        contributions = coefs * feature_values
        ranked_indices = np.argsort(np.abs(contributions))[::-1]

        factors = []
        for idx in ranked_indices:
            if len(factors) >= top_n:
                break

            contrib = contributions[idx]
            if abs(contrib) < 1e-4:
                continue

            raw_name = feature_names[idx] if (feature_names and idx < len(feature_names)) else f"feature_{idx}"
            parts = raw_name.split("__")
            clean_name = parts[-1]

            label = _FEATURE_LABELS.get(clean_name, clean_name.replace("_", " ").title())
            direction = "increases" if contrib > 0 else "reduces"
            factors.append(f"{label} {direction} churn risk")

        return factors

    except Exception as exc:
        print(f"  [WARN] Could not compute feature importance: {exc}")
        return []


def run_single_prediction(customer: CustomerInput) -> dict:
    """
    Run the full pipeline on one customer and return a prediction dict.
    Raises ValueError if the model is not loaded.
    """
    if model is None:
        raise ValueError("Model is not loaded. Please train the model first.")

    df = customer_to_dataframe(customer)

    # Predict class (0=No, 1=Yes) and probability
    pred_class = int(model.predict(df)[0])
    pred_proba = float(model.predict_proba(df)[0][1])  # probability of Churn=Yes

    prediction  = "Yes" if pred_class == 1 else "No"
    risk_level  = derive_risk_level(pred_proba)

    # Compute explainability factors from model coefficients
    important_factors = get_important_factors(df)

    # Prescribe retention action and simulate post-intervention churn probability
    retention_rec = (
        retention_engine.analyze_and_prescribe(df, pred_proba, important_factors)
        if retention_engine
        else None
    )

    return {
        "customer_id":              customer.customer_id or "unknown",
        "prediction":               prediction,
        "churn_probability":        round(pred_proba, 4),
        "churn_percentage":         round(pred_proba * 100, 2),
        "risk_level":               risk_level,
        "model_version":            model_metadata.get("model_version", "v1"),
        "important_factors":        important_factors,
        "retention_recommendation": retention_rec,
    }


# ══════════════════════════════════════════════════════════════════════════════
# Endpoints
# ══════════════════════════════════════════════════════════════════════════════

@app.get("/health", tags=["System"])
def health_check():
    """
    Check if the ML service is running and the model is loaded.
    The Node.js backend calls this to verify connectivity.
    """
    return {
        "success":       True,
        "message":       "Churn ML service is running",
        "model_loaded":  model is not None,
        "model_version": model_metadata.get("model_version", "unknown"),
    }


@app.get("/model-info", tags=["System"])
def model_info():
    """
    Return the model metadata: algorithm used, evaluation metrics,
    and the list of features it was trained on.
    """
    if not model_metadata:
        raise HTTPException(
            status_code=503,
            detail="Model metadata not available. Train the model first."
        )
    return {
        "success": True,
        "data":    model_metadata,
    }


@app.get("/retention-info", tags=["Retention"])
def retention_info():
    """
    Return metadata regarding the offline counterfactual retention engine.
    """
    return {
        "success": True,
        "engine": "Prescriptive ML Counterfactual Retention Optimizer",
        "requires_api_key": False,
        "mode": "100% Offline Machine Learning Simulation",
        "supported_interventions": [
            "12-Month Contract Lock with 15% Rate Guarantee",
            "24-Month Maximum Value Contract Lock (20% Rate Protection)",
            "Complimentary Fiber Care & Priority Technical Support Suite",
            "All-in-One Retention Package: Contract Saver & Fiber Care Bundle",
            "AutoPay Transition Perks & Monthly Bill Credit",
            "VIP Customer Appreciation Rewards Pack (Tenure Honor Tier)",
            "Loyalty Check-In & Service Satisfaction Review",
        ],
    }


@app.post("/predict", tags=["Prediction"])
def predict_single(request: SinglePredictRequest):
    """
    Predict churn for a single customer.

    The Node.js backend calls this endpoint after the user manually enters
    a customer's details or selects a customer from the database.

    Request body must contain a 'customer' object with the customer's features.
    """
    if model is None:
        raise HTTPException(
            status_code=503,
            detail="Model is not loaded. Run 'python model/train_model.py' first."
        )

    try:
        result = run_single_prediction(request.customer)
        return {
            "success": True,
            "data":    result,
        }
    except Exception as e:
        raise HTTPException(
            status_code=422,
            detail=f"Prediction failed: {str(e)}"
        )


@app.post("/predict/bulk", tags=["Prediction"])
def predict_bulk(request: BulkPredictRequest):
    """
    Predict churn for multiple customers in one request.

    If one customer has invalid data, that customer is skipped with an error
    message but the rest are still processed. The response includes both
    the successful predictions and any errors.
    """
    if model is None:
        raise HTTPException(
            status_code=503,
            detail="Model is not loaded. Run 'python model/train_model.py' first."
        )

    if not request.customers:
        raise HTTPException(
            status_code=400,
            detail="The 'customers' list cannot be empty."
        )

    results = []
    errors  = []

    for customer in request.customers:
        try:
            result = run_single_prediction(customer)
            results.append(result)
        except Exception as e:
            errors.append({
                "customer_id": customer.customer_id or "unknown",
                "error":       str(e),
            })

    return {
        "success":    True,
        "total":      len(request.customers),
        "processed":  len(results),
        "failed":     len(errors),
        "results":    results,
        "errors":     errors,
    }
