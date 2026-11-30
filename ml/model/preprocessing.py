import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator, TransformerMixin

# ------------------------------------------------------------------
# Feature lists — baseline columns from raw customer records
# ------------------------------------------------------------------

NUMERICAL_FEATURES = [
    "SeniorCitizen",    # 0 or 1
    "tenure",           # months the customer has been with the company
    "MonthlyCharges",   # current monthly bill amount
    "TotalCharges",     # total amount billed so far
]

CATEGORICAL_FEATURES = [
    "gender",
    "Partner",
    "Dependents",
    "PhoneService",
    "MultipleLines",
    "InternetService",
    "OnlineSecurity",
    "OnlineBackup",
    "DeviceProtection",
    "TechSupport",
    "StreamingTV",
    "StreamingMovies",
    "Contract",
    "PaperlessBilling",
    "PaymentMethod",
]

# Engineered numerical features computed by TelcoFeatureEngineer
ENGINEERED_NUMERICAL_FEATURES = [
    "billing_ratio",
    "avg_monthly_charges",
    "charge_increase",
    "tenure_years",
    "is_new_customer",
    "is_long_tenure",
    "streaming_count",
    "security_support_count",
    "total_addon_services",
    "has_internet",
    "is_fiber_optic",
    "is_month_to_month",
    "is_electronic_check",
    "is_single_senior",
]

ALL_NUMERICAL_FEATURES = NUMERICAL_FEATURES + ENGINEERED_NUMERICAL_FEATURES


class TelcoFeatureEngineer(BaseEstimator, TransformerMixin):
    """
    Scikit-learn compatible domain feature engineering for churn prediction.
    Extracts high-leverage telecom features without leaking validation/test targets.
    """
    def fit(self, X, y=None):
        return self

    def transform(self, X):
        X = X.copy()

        # Ensure numeric fields exist and are clean
        tenure = pd.to_numeric(X.get("tenure", 0), errors="coerce").fillna(0)
        monthly = pd.to_numeric(X.get("MonthlyCharges", 0), errors="coerce").fillna(0)
        total = pd.to_numeric(X.get("TotalCharges", 0), errors="coerce").fillna(0)

        # 1. Billing ratios and pricing trend
        expected_total = monthly * tenure
        X["billing_ratio"] = np.where(expected_total > 0, total / (expected_total + 1e-5), 1.0)
        X["avg_monthly_charges"] = total / (tenure + 1.0)
        X["charge_increase"] = monthly - X["avg_monthly_charges"]

        # 2. Tenure progression
        X["tenure_years"] = tenure / 12.0
        X["is_new_customer"] = (tenure <= 6).astype(int)
        X["is_long_tenure"] = (tenure >= 48).astype(int)

        # 3. Addon services density
        streaming_tv = (X.get("StreamingTV", "") == "Yes").astype(int)
        streaming_movies = (X.get("StreamingMovies", "") == "Yes").astype(int)
        X["streaming_count"] = streaming_tv + streaming_movies

        sec_1 = (X.get("OnlineSecurity", "") == "Yes").astype(int)
        sec_2 = (X.get("OnlineBackup", "") == "Yes").astype(int)
        sec_3 = (X.get("DeviceProtection", "") == "Yes").astype(int)
        sec_4 = (X.get("TechSupport", "") == "Yes").astype(int)
        X["security_support_count"] = sec_1 + sec_2 + sec_3 + sec_4
        X["total_addon_services"] = X["streaming_count"] + X["security_support_count"]

        # 4. Behavioral and vulnerability flags
        X["has_internet"] = (X.get("InternetService", "No") != "No").astype(int)
        X["is_fiber_optic"] = (X.get("InternetService", "") == "Fiber optic").astype(int)
        X["is_month_to_month"] = (X.get("Contract", "") == "Month-to-month").astype(int)
        X["is_electronic_check"] = (X.get("PaymentMethod", "") == "Electronic check").astype(int)

        senior_series = pd.to_numeric(X.get("SeniorCitizen", 0), errors="coerce").fillna(0)
        X["is_single_senior"] = ((senior_series == 1) & (X.get("Partner", "") == "No")).astype(int)

        return X


def load_and_clean(filepath: str) -> pd.DataFrame:
    """
    Load raw Kaggle Telco Churn CSV and perform basic cleaning:
    - Strips whitespace
    - Coerces TotalCharges to float and fills tenure=0 blanks with 0
    - Removes duplicate rows
    - Maps Churn Yes/No to 1/0
    """
    df = pd.read_csv(filepath)

    str_cols = df.select_dtypes(include="object").columns
    for col in str_cols:
        df[col] = df[col].str.strip()

    df["TotalCharges"] = pd.to_numeric(df["TotalCharges"], errors="coerce")
    blank_count = df["TotalCharges"].isna().sum()
    if blank_count > 0:
        print(f"  [preprocessing] Filling {blank_count} blank TotalCharges with 0 (new customers)")
    df["TotalCharges"] = df["TotalCharges"].fillna(0)

    dupes = df.duplicated().sum()
    if dupes > 0:
        print(f"  [preprocessing] Dropping {dupes} duplicate rows")
        df = df.drop_duplicates()

    df["Churn"] = df["Churn"].map({"Yes": 1, "No": 0})
    return df
