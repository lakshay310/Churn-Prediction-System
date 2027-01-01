# ChurnGuard AI — Enterprise Customer Churn Prediction & Retention Platform

> **"Predict Churn. Understand Customers. Retain Smarter."**

ChurnGuard AI is an enterprise analytics platform for telecommunications customer churn prediction, directional feature explainability, and prescriptive retention strategy optimization. It pairs a calibrated scikit-learn machine learning pipeline with a 100% offline counterfactual retention engine (zero external API keys required).

---

## 🌟 Key Platform Capabilities

1. **Production Calibrated Machine Learning (`Model v2`)**
   - **80.70% Accuracy** and **67.47% Precision** on the 1,409-row stratified holdout test set (`52.67%` Recall, `0.5916` F1 Score at default `0.5` threshold)
   - **0.8466 ROC-AUC**, **0.6640 PR-AUC**, and **0.1350 Brier Score** with L2-regularized Logistic Regression (`C=0.2`) and `TelcoFeatureEngineer`
   - **Retention Mode Threshold Tuning (`0.3378`)** yielding **73.26% Recall** (`0.6321` F1 Score) for proactive at-risk intervention
   - Per-customer directional feature attribution explainability (`"Why this customer may churn"`)

2. **Offline Prescriptive ML & Counterfactual Retention Engine**
   - Powered by `RetentionEngine` (`ml/model/retention_engine.py`) inside the Python FastAPI service—runs **100% offline with zero API keys**
   - Simulates candidate telecom interventions (12-Month & 24-Month Contract Locks, Fiber Care & Priority Tech Support, All-in-One Retention Bundle, AutoPay Transition Perks, VIP Tenured Rewards, or Loyalty Check-In) directly through `churn_model.pkl` to rank offers by risk reduction uplift minus cost penalty
   - Outputs quantified post-intervention churn probabilities (`simulatedNewProbability`, `simulatedRiskReduction`), urgency tiers (`HIGH` / `MEDIUM` / `LOW`), agent actions, and ready-to-send customer engagement scripts
   - Includes a Node.js in-house rule-based fallback (`server/utils/geminiService.js`) with optional opt-in Gemini synthesis (`USE_GEMINI_FALLBACK=true`, disabled by default)

3. **Enterprise Dark Design System**
   - Design tokens (`client/src/index.css`): Background (`#080B14`), Sidebar (`#0D1220`), Surfaces (`#111827`), Elevated (`#151D2F`), Accents (`#818CF8`, `#A78BFA`, `#22D3EE`), Risk Tiers (`#FB7185`, `#FBBF24`, `#34D399`)
   - Responsive sidebar & top-bar shell (`Sidebar.jsx`, `Navbar.jsx`) with Recharts analytics and SVG circular probability gauges (`ChurnGauge.jsx`)
   - Built for desktop, laptop, tablet, and mobile viewports with dark-mode contrast and keyboard-accessible controls

4. **Multi-Step Prediction Studio, Retention Dossier & Bulk CSV Ingestion**
   - **5-Step Guided Prediction Wizard** (`Profile`, `Usage`, `Experience`, `Review`, `Intelligence`) with live churn scoring, copyable outreach scripts, and retention outcome logging
   - **Customer Retention Dossier** (`CustomerDetail.jsx`) with profile/billing/service quadrants, live prediction recalculation (`POST /api/predictions/recalculate/:customerId`), and retention status tracking (`PENDING`, `OFFERED`, `ACCEPTED`, `DECLINED`)
   - **Pre-Validation CSV Batch Uploader** (`UploadCSV.jsx`, 10 MB backend limit) with 5-row preview, missing header warnings, duplicate ID detection, downloadable CSV template & validation error report, and asynchronous background ML scoring
   - **Reporting & Playbooks** (`Reports.jsx`) featuring portfolio risk breakdowns, contract & payment-channel analytics, AI Retention Playbooks, and CSV / printable HTML-to-PDF exports

---

## 🏗️ Architecture & Component Topology

```
customer-churn/
├── client/                         # React 18 + Vite Frontend (Port 3000)
│   ├── public/favicon.svg
│   ├── src/
│   │   ├── assets/mockData.js      # Offline fallback demo datasets
│   │   ├── components/             # Reusable UI Components
│   │   │   ├── ChartPanel.jsx      # Styled Recharts container wrapper
│   │   │   ├── ChurnGauge.jsx      # SVG circular churn probability gauge
│   │   │   ├── CustomerTable.jsx   # Searchable, sortable, multi-filtered table
│   │   │   ├── ManualPredictionForm.jsx # 5-step guided prediction wizard
│   │   │   ├── Navbar.jsx          # Breadcrumbs, global search, alerts, user menu
│   │   │   ├── PredictionCard.jsx  # Prediction summary card with retention preview
│   │   │   ├── Sidebar.jsx         # Collapsible grouped enterprise navigation
│   │   │   └── UploadCSV.jsx       # Drag-and-drop CSV ingestion & pre-validation
│   │   ├── context/AuthContext.jsx # JWT auth state & persistence
│   │   ├── pages/                  # Application Routes
│   │   │   ├── Dashboard.jsx       # Executive KPIs & 6-chart intelligence grid
│   │   │   ├── Customers.jsx       # Unified DB + manual customer directory
│   │   │   ├── CustomerDetail.jsx  # Customer Retention Dossier & action modal
│   │   │   ├── PredictionResults.jsx # Prediction cards grid & risk filter tabs
│   │   │   ├── UploadData.jsx      # Dataset ingestion workspace & schema guide
│   │   │   ├── Reports.jsx         # Portfolio analytics, playbooks, CSV/PDF export
│   │   │   └── Login.jsx           # JWT login/register with demo quick-fill
│   │   ├── services/api.js         # Centralized Axios API client
│   │   ├── utils/manualPredictions.js # LocalStorage helper for manual runs
│   │   ├── App.jsx                 # Protected routing & layout shell
│   │   ├── index.css               # ChurnGuard AI dark design tokens
│   │   └── index.jsx               # React entry point
│   ├── .env.example
│   ├── vite.config.js
│   └── package.json
├── server/                         # Node.js + Express Backend API (Port 5000)
│   ├── config/
│   │   ├── db.js                   # PostgreSQL (Neon) connection pool & schema init
│   │   └── seedAdmin.js            # Idempotent demo admin & 20 customers seeder
│   ├── controllers/                # auth, customer, prediction, upload controllers
│   ├── middleware/                 # JWT authMiddleware & errorHandler
│   ├── models/                     # PostgreSQL data models (Customer, Prediction, User)
│   ├── routes/                     # /api/auth, /api/customers, /api/predictions, /api/upload
│   ├── utils/
│   │   ├── callMLService.js        # Node.js → FastAPI Python ML bridge
│   │   └── geminiService.js        # ML recommendation passthrough, rules fallback & optional Gemini override
│   ├── test_retention_rules.js     # Standalone retention rules test script
│   ├── server.js                   # Express app, Helmet, CORS, rate limiting & routes
│   ├── .env.example
│   └── package.json
├── ml/                             # Python FastAPI Microservice & ML Pipeline (Port 8000)
│   ├── data/
│   │   └── WA_Fn-UseC_-Telco-Customer-Churn.csv # Kaggle Telco dataset (7,043 rows)
│   ├── model/
│   │   ├── preprocessing.py        # TelcoFeatureEngineer & dataset cleaner
│   │   ├── retention_engine.py     # Offline counterfactual RetentionEngine
│   │   ├── train_model.py          # 5-fold Stratified CV training & benchmarking
│   │   ├── churn_model.pkl         # Fitted production sklearn pipeline artifact
│   │   ├── model_metadata.json     # Production metrics & CV benchmark summary
│   │   └── feature_importance.png  # Top 15 risk/retention drivers chart
│   ├── app.py                      # FastAPI service (/health, /model-info, /retention-info, /predict)
│   ├── analyze_dataset.py          # Exploratory Telco churn breakdown script
│   ├── test_model_pipeline.py      # Inference smoke-test script
│   ├── package.json                # Convenience npm scripts for ML service
│   └── requirements.txt
└── database/
    ├── README.md                   # Neon PostgreSQL connection & schema guide
    └── schema.sql                  # PostgreSQL DDL schema & triggers
```

---

## 📊 Machine Learning Model Benchmarks

A 5-fold Stratified Cross-Validation benchmark was conducted across candidate classifiers on the Kaggle Telco Customer Churn training split (`5,634` rows out of `7,043` total samples):

| Model Candidate (5-Fold CV) | Accuracy | Precision | Recall | F1 Score | ROC-AUC | PR-AUC |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Baseline Logistic Regression (Balanced) | 75.35% | 52.34% | 79.46% | 0.6310 | 0.8479 | 0.6656 |
| Random Forest Classifier | 76.09% | 53.39% | 78.46% | 0.6353 | 0.8471 | 0.6594 |
| HistGradientBoosting Classifier | 76.62% | 54.51% | 72.24% | 0.6213 | 0.8330 | 0.6311 |
| XGBoost Classifier | 75.44% | 52.47% | 79.06% | 0.6307 | 0.8483 | 0.6659 |
| **Optimized Calibrated Logistic Regression (`C=0.2`)** | **80.67%** | **67.44%** | **52.64%** | **0.5906** | **0.8479** | **0.6666** |

### Holdout Test Set Performance (`N = 1,409`, 20% Stratified Split)

| Evaluation Mode | Accuracy | Precision | Recall | F1 Score | ROC-AUC | PR-AUC | Brier Score | MAE (Discrete / Proba) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Model v2 — Default Threshold (`0.500`)** | **80.70%** | **67.47%** | 52.67% | 0.5916 | **0.8466** | **0.6640** | **0.1350** | 0.1930 / 0.2679 |
| **Model v2 — Retention Mode (`0.3378`)** | 77.36% | 55.58% | **73.26%** | **0.6321** | **0.8466** | **0.6640** | **0.1350** | — |

### Feature Engineering Highlights (`TelcoFeatureEngineer`)
`ml/model/preprocessing.py` computes 14 domain features alongside the 4 base numerical columns and 15 categorical attributes:
- **Billing Dynamics:** `billing_ratio` (total vs. expected charges), `avg_monthly_charges`, `charge_increase` (current bill vs. historical average)
- **Lifecycle & Tenure:** `tenure_years`, `is_new_customer` (`tenure <= 6`), `is_long_tenure` (`tenure >= 48`)
- **Service Density:** `streaming_count`, `security_support_count`, `total_addon_services`
- **Risk Flags:** `has_internet`, `is_fiber_optic`, `is_month_to_month`, `is_electronic_check`, `is_single_senior`

---

## ⚙️ Prerequisites & Environment Setup

- **Node.js** `>= 18.0.0`
- **Python** 3.x with `pandas`, `numpy`, `scikit-learn`, `joblib` installed, plus `ml/requirements.txt` (`fastapi`, `uvicorn[standard]`, `matplotlib`)
- **PostgreSQL** via [Neon PostgreSQL](https://neon.tech) (serverless Postgres) or a local PostgreSQL 14+ instance

Configure environment files from the provided examples before starting the backend and frontend:

1. **Backend (`server/.env` from `server/.env.example`):**
   - `PORT=5000`
   - `DATABASE_URL=postgresql://user:password@ep-example-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require` *(or local `postgresql://postgres:postgres@localhost:5432/churn_prediction`)*
   - `JWT_SECRET=<your_secret>`
   - `ML_SERVICE_URL=http://localhost:8000`
   - `CLIENT_URL=http://localhost:3000`
   - `USE_GEMINI_FALLBACK=false` *(optional cloud LLM override; offline ML counterfactual retention engine is active by default)*

2. **Frontend (`client/.env` from `client/.env.example`):**
   - `VITE_API_URL=http://localhost:5000/api`

---

## 🚀 Running All Services

### 1. Python ML Service (Port 8000)
```powershell
cd ml
pip install -r requirements.txt
python -m uvicorn app:app --host 0.0.0.0 --port 8000 --reload
```
*(Optional: retrain `churn_model.pkl`, `model_metadata.json`, and `feature_importance.png` via `python model/train_model.py`)*

### 2. Node.js Express Backend (Port 5000)
```powershell
cd server
npm install
npm run dev
```

### 3. React Vite Frontend (Port 3000)
```powershell
cd client
npm install
npm run dev
```

---

## 🛡️ Default Demo Credentials

On startup, `server/config/seedAdmin.js` idempotently seeds a default administrator account along with 20 sample customers and risk predictions:
- **Email:** `admin@churnai.com`
- **Password:** `password123`

---

## 🧪 Verification & Health Check Endpoints

- **Express Backend Health:** `GET http://localhost:5000/api/health`
- **FastAPI ML Health:** `GET http://localhost:8000/health`
- **FastAPI Model Metadata:** `GET http://localhost:8000/model-info`
- **FastAPI Retention Engine Info:** `GET http://localhost:8000/retention-info`
- **FastAPI Swagger Docs:** `http://localhost:8000/docs`
- **Frontend Dashboard:** `http://localhost:3000/dashboard`
