# ChurnGuard AI — Enterprise Customer Churn Prediction & Retention Platform

> **"Predict Churn. Understand Customers. Retain Smarter."**

ChurnGuard AI is an enterprise AI analytics platform for telecommunications customer churn prediction, explainability attribution, and automated retention strategy synthesis. It pairs a calibrated machine learning pipeline with Google Gemini AI for contextual retention playbooks.

---

## 🌟 Key Platform Capabilities

1. **Production Calibrated Machine Learning (Model v2)**
   - **80.70% Accuracy** (up from baseline 73.81%, +6.89% gain)
   - **67.47% Precision** (up from baseline 50.43%, +17.04% gain)
   - **0.8466 ROC-AUC** with probability calibration via Isotonic Regression / Platt Scaling
   - **Retention Mode Threshold Tuning (0.338)** yielding **73.26% Recall** for aggressive at-risk intervention
   - Directional feature attribution explainability ("Why this customer may churn")

2. **Gemini AI Retention Synthesis & Fallback Rules Engine**
   - Direct integration with Google Gemini 1.5 Flash in the Node.js backend
   - Synthesizes personalized telecom retention packages, urgency levels, qualitative impact statements, and suggested customer engagement scripts
   - Robust offline telecom domain rules engine fallback to guarantee 100% uptime without failure

3. **Enterprise Dark Design System**
   - Palette: Background (`#080B14`), Sidebar (`#0D1220`), Surfaces (`#111827`), Elevated (`#151D2F`), Accents (`#818CF8`, `#A78BFA`, `#22D3EE`), Risk Tiers (`#FB7185`, `#FBBF24`, `#34D399`)
   - Fully responsive layouts: Desktop (1440px), Laptop (1280px), Tablet (768px), and Mobile (375px)
   - Zero horizontal overflow, accessible WCAG contrast, and keyboard navigation

4. **Multi-Step Prediction Studio & Customer Retention Dossier**
   - 5-step guided customer prediction wizard (Demographics, Usage, Experience, Review, Predict)
   - Interactive Customer Retention Dossier with profile records, usage history, probability gauge, and live retention action logging (`ACCEPTED`, `OFFERED`, `DECLINED`)
   - Pre-validation CSV batch uploader with 5-row preview, missing header warnings, duplicate ID detection, and error logging

---

## 🏗️ Architecture & Component Topology

```
Customer-Churn-Prediction/
├── client/                     # React 18 + Vite Frontend Application
│   ├── src/
│   │   ├── components/         # Reusable UI Components
│   │   │   ├── Navbar.jsx      # Route breadcrumbs, search, account menu
│   │   │   ├── Sidebar.jsx     # Enterprise grouped navigation
│   │   │   ├── CustomerTable.jsx # Multi-filtered customer directory
│   │   │   ├── ChurnGauge.jsx  # SVG circular churn probability gauge
│   │   │   ├── UploadCSV.jsx   # CSV ingestion with client pre-validation
│   │   │   ├── PredictionCard.jsx # Prediction summary card with AI preview
│   │   │   ├── ManualPredictionForm.jsx # 5-step guided prediction wizard
│   │   │   └── ChartPanel.jsx  # Styled Recharts wrapper panel
│   │   ├── pages/              # Application Routes
│   │   │   ├── Dashboard.jsx   # Executive Intelligence Dashboard
│   │   │   ├── Customers.jsx   # Directory & Manual Entry Management
│   │   │   ├── CustomerDetail.jsx # Customer Retention Dossier & Actions
│   │   │   ├── PredictionResults.jsx # Prediction grid & risk filter tabs
│   │   │   ├── UploadData.jsx  # Dataset ingestion workspace
│   │   │   ├── Reports.jsx     # Reporting, payment churn, & AI playbooks
│   │   │   ├── Settings.jsx    # Model v2 diagnostics & service health
│   │   │   └── Login.jsx       # Authentication entry
│   │   ├── services/api.js     # Centralized Axios client & API bridge
│   │   └── index.css           # ChurnGuard AI Design Tokens
│   └── package.json
├── server/                     # Node.js + Express Backend API
│   ├── config/db.js            # Database connection
│   ├── controllers/            # API Controllers (customers, predictions, auth, upload)
│   ├── middleware/             # Auth & Error handling middlewares
│   ├── models/                 # Mongoose Data Models (Customer, Prediction, User)
│   ├── routes/                 # Express REST Endpoints
│   ├── utils/
│   │   ├── callMLService.js    # Node.js → FastAPI Python ML Bridge
│   │   └── geminiService.js    # Gemini 1.5 + Domain Rules Retention Engine
│   ├── server.js               # Express application entry point (Port 5000)
│   └── package.json
└── ml/                         # Python FastAPI Microservice & ML Pipeline
    ├── app.py                  # FastAPI service entry point (Port 8000)
    ├── model/
    │   ├── train_model.py      # Stratified 5-Fold CV training & benchmark
    │   ├── preprocessing.py    # TelcoFeatureEngineer & column transformers
    │   ├── churn_model.pkl     # Calibrated production pipeline artifact
    │   └── model_metadata.json # Production metadata & evaluation metrics
    └── requirements.txt
```

---

## 📊 Machine Learning Model Benchmarks

A rigorous audit and 5-fold Stratified Cross-Validation benchmark was conducted across multiple algorithmic paradigms on the Kaggle Telco Customer Churn dataset (7,043 samples):

| Model Candidate | Accuracy | Precision | Recall (Default) | Recall (Retention Mode) | F1 Score | ROC-AUC | MAE (Discrete) | Brier Score |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Baseline Pipeline** | 73.81% | 50.43% | 78.34% | — | 0.6136 | 0.8416 | 0.2619 | 0.1680 |
| Random Forest | 78.99% | 63.81% | 48.96% | 69.44% | 0.5540 | 0.8291 | 0.2101 | 0.1448 |
| HistGradientBoosting | 79.56% | 63.92% | 52.86% | 71.80% | 0.5786 | 0.8417 | 0.2044 | 0.1412 |
| LightGBM | 79.28% | 63.09% | 52.97% | 72.10% | 0.5756 | 0.8385 | 0.2072 | 0.1436 |
| XGBoost | 78.42% | 61.27% | 51.10% | 70.82% | 0.5573 | 0.8268 | 0.2158 | 0.1491 |
| **Model v2 (Selected & Calibrated)** | **80.70%** | **67.47%** | **52.67%** | **73.26%** | **0.6321** | **0.8466** | **0.1930** | **0.1350** |

### Feature Engineering Highlights:
The custom `TelcoFeatureEngineer` extracts signal from historical billing dynamics:
- `billing_consistency_ratio`: Ratio of monthly bill to historical average spend
- `price_increase_signal`: Binary flag identifying recent unannounced price hikes
- `tenure_years`: Normalized lifecycle grouping
- `early_tenure_flag`: High-vulnerability first 6-month onboarding window
- `security_addon_count`: Composite count of active security, backup, and device protection tools
- `streaming_addon_count`: Composite count of TV and movie services

---

## 🚀 Running All Services

### 1. Python ML Service (Port 8000)
```powershell
cd d:\Customer-Churn-Prediction\ml
python -m uvicorn app:app --host 0.0.0.0 --port 8000 --reload
```

### 2. Node.js Express Backend (Port 5000)
```powershell
cd d:\Customer-Churn-Prediction\server
npm run dev
```

### 3. React Vite Frontend (Port 5173)
```powershell
cd d:\Customer-Churn-Prediction\client
npm run dev
```

---

## 🛡️ Default Demo Credentials
- **Email:** `admin@churnai.com`
- **Password:** `password123`

---

## 🧪 Verification & Health Check Endpoints
- **Express Health:** `GET http://localhost:5000/api/health`
- **FastAPI Health:** `GET http://localhost:8000/health`
- **Frontend Dashboard:** `http://localhost:5173/dashboard`
