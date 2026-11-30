import pandas as pd
import numpy as np

DATA_PATH = "d:/Customer-Churn-Prediction/ml/data/WA_Fn-UseC_-Telco-Customer-Churn.csv"
df = pd.read_csv(DATA_PATH)

print("=== DATASET OVERVIEW ===")
print(f"Total Rows: {df.shape[0]}, Total Columns: {df.shape[1]}")
df["TotalCharges"] = pd.to_numeric(df["TotalCharges"].astype(str).str.strip(), errors="coerce").fillna(0)
df["Churn_Num"] = df["Churn"].map({"Yes": 1, "No": 0})

overall_churn = df["Churn_Num"].mean() * 100
print(f"Overall Churn Rate: {overall_churn:.2f}% (Stay: {(100-overall_churn):.2f}%)")

print("\n=== CHURN RATE BY CONTRACT ===")
contract_grp = df.groupby("Contract")["Churn_Num"].agg(["count", "mean"])
contract_grp["churn_pct"] = (contract_grp["mean"] * 100).round(2)
print(contract_grp[["count", "churn_pct"]])

print("\n=== CHURN RATE BY INTERNET SERVICE ===")
net_grp = df.groupby("InternetService")["Churn_Num"].agg(["count", "mean"])
net_grp["churn_pct"] = (net_grp["mean"] * 100).round(2)
print(net_grp[["count", "churn_pct"]])

print("\n=== CHURN RATE BY TECH SUPPORT ===")
tech_grp = df.groupby("TechSupport")["Churn_Num"].agg(["count", "mean"])
tech_grp["churn_pct"] = (tech_grp["mean"] * 100).round(2)
print(tech_grp[["count", "churn_pct"]])

print("\n=== CHURN RATE BY PAYMENT METHOD ===")
pay_grp = df.groupby("PaymentMethod")["Churn_Num"].agg(["count", "mean"])
pay_grp["churn_pct"] = (pay_grp["mean"] * 100).round(2)
print(pay_grp[["count", "churn_pct"]])

df["TenureCohort"] = pd.cut(
    df["tenure"],
    bins=[-1, 6, 12, 24, 36, 48, 60, 72],
    labels=["0-6 mo", "7-12 mo", "1-2 yr", "2-3 yr", "3-4 yr", "4-5 yr", "5-6 yr"]
)
print("\n=== CHURN RATE BY TENURE COHORT ===")
ten_grp = df.groupby("TenureCohort", observed=False)["Churn_Num"].agg(["count", "mean"])
ten_grp["churn_pct"] = (ten_grp["mean"] * 100).round(2)
print(ten_grp[["count", "churn_pct"]])

print("\n=== MONTHLY CHARGES IMPACT ===")
print(df.groupby("Churn")["MonthlyCharges"].describe().round(2))

print("\n=== MULTIVARIATE RISK COMBINATIONS ===")
high_risk_combo = df[(df["Contract"] == "Month-to-month") & (df["InternetService"] == "Fiber optic") & (df["TechSupport"] == "No")]
print(f"Customers with Month-to-Month + Fiber + No TechSupport: {len(high_risk_combo)} rows, Churn Rate: {(high_risk_combo['Churn_Num'].mean()*100):.2f}%")

low_risk_combo = df[(df["Contract"] == "Two year") & (df["TechSupport"] == "Yes")]
print(f"Customers with 2-Year Contract + TechSupport: {len(low_risk_combo)} rows, Churn Rate: {(low_risk_combo['Churn_Num'].mean()*100):.2f}%")

