import sys
import os
import json
import pandas as pd
import numpy as np

sys.path.insert(0, "d:/Customer-Churn-Prediction/ml")
from app import run_single_prediction, CustomerInput, derive_risk_level, model, model_metadata

print("=== 1. VERIFYING MODEL ASSETS ===")
print(f"Model Object: {type(model)}")
print(f"Algorithm: {model_metadata.get('algorithm')}")
print(f"Trained Version: {model_metadata.get('model_version')}")
print(f"Retention Threshold: {model_metadata.get('retention_threshold')}")

test_customers = [
    {
        "name": "Alice (High Risk: New, Fiber, Month-to-Month, High Bill, No Support)",
        "input": CustomerInput(
            customer_id="TEST-ALICE",
            gender="Female",
            senior_citizen=0,
            partner="No",
            dependents="No",
            tenure=1.0,
            phone_service="Yes",
            multiple_lines="No",
            internet_service="Fiber optic",
            online_security="No",
            online_backup="No",
            device_protection="No",
            tech_support="No",
            streaming_tv="Yes",
            streaming_movies="Yes",
            contract="Month-to-month",
            paperless_billing="Yes",
            payment_method="Electronic check",
            monthly_charges=95.0,
            total_charges=95.0,
        )
    },
    {
        "name": "Bob (Low Risk: 5 Years, DSL, 2-Year Contract, Automatic Pay, Full Security)",
        "input": CustomerInput(
            customer_id="TEST-BOB",
            gender="Male",
            senior_citizen=0,
            partner="Yes",
            dependents="Yes",
            tenure=60.0,
            phone_service="Yes",
            multiple_lines="Yes",
            internet_service="DSL",
            online_security="Yes",
            online_backup="Yes",
            device_protection="Yes",
            tech_support="Yes",
            streaming_tv="No",
            streaming_movies="No",
            contract="Two year",
            paperless_billing="No",
            payment_method="Bank transfer (automatic)",
            monthly_charges=55.0,
            total_charges=3300.0,
        )
    },
    {
        "name": "Carol (Borderline Risk: 18 Mos, 1-Year Contract, Fiber with Tech Support)",
        "input": CustomerInput(
            customer_id="TEST-CAROL",
            gender="Female",
            senior_citizen=1,
            partner="Yes",
            dependents="No",
            tenure=18.0,
            phone_service="Yes",
            multiple_lines="Yes",
            internet_service="Fiber optic",
            online_security="Yes",
            online_backup="No",
            device_protection="Yes",
            tech_support="Yes",
            streaming_tv="Yes",
            streaming_movies="No",
            contract="One year",
            paperless_billing="Yes",
            payment_method="Credit card (automatic)",
            monthly_charges=85.0,
            total_charges=1530.0,
        )
    },
    {
        "name": "David (Edge Case: Brand New Customer, 0 Tenure, Only Phone Service)",
        "input": CustomerInput(
            customer_id="TEST-DAVID",
            gender="Male",
            senior_citizen=0,
            partner="No",
            dependents="No",
            tenure=0.0,
            phone_service="Yes",
            multiple_lines="No",
            internet_service="No",
            online_security="No internet service",
            online_backup="No internet service",
            device_protection="No internet service",
            tech_support="No internet service",
            streaming_tv="No internet service",
            streaming_movies="No internet service",
            contract="Month-to-month",
            paperless_billing="No",
            payment_method="Mailed check",
            monthly_charges=20.0,
            total_charges=0.0,
        )
    }
]

print("\n=== 2. RUNNING DYNAMIC PREDICTIONS ON ARBITRARY NEW CUSTOMERS ===")
for tc in test_customers:
    res = run_single_prediction(tc["input"])
    print(f"\n--- {tc['name']} ---")
    print(f"  Prediction Decision : {res['prediction']} (Probability: {res['churn_percentage']}%)")
    print(f"  Business Risk Tier  : {res['risk_level']}")
    print(f"  Key Drivers (Top 3) :")
    for f in res["important_factors"][:3]:
        print(f"    * {f}")

