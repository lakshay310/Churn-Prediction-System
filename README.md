# ChurnGuard AI
### Enterprise Customer Churn Prediction & Retention Intelligence Platform

<p align="center">
  <strong>Predict Churn. Understand Customers. Retain Smarter.</strong>
</p>

<p align="center">
  <a href="https://churn-prediction-system-five.vercel.app/">
    <img src="https://img.shields.io/badge/Live%20Demo-Visit%20Website-6366F1?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo"/>
  </a>
  <img src="https://img.shields.io/badge/Python-3.x-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python"/>
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React"/>
  <img src="https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js"/>
  <img src="https://img.shields.io/badge/Machine%20Learning-scikit--learn-F7931E?style=for-the-badge&logo=scikitlearn&logoColor=white" alt="Machine Learning"/>
  <img src="https://img.shields.io/badge/Database-PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL"/>
</p>

---

## 🌐 Live Application

**Experience ChurnGuard AI:**  
[https://churn-prediction-system-five.vercel.app/](https://churn-prediction-system-five.vercel.app/)

ChurnGuard AI is an enterprise-oriented customer analytics and retention platform designed to help telecommunications businesses identify customers at risk of leaving, understand the factors influencing their decisions, and develop targeted retention strategies.

The platform combines a calibrated machine learning pipeline, customer analytics, explainable predictions, and an offline counterfactual retention engine to transform churn predictions into actionable business decisions.

Unlike traditional churn prediction systems that simply classify customers as likely to leave or stay, ChurnGuard AI also evaluates potential retention interventions and estimates their impact on individual customer churn probabilities.

## 📌 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [Machine Learning Architecture](#-machine-learning-architecture)
- [Model Performance](#-model-performance)
- [Retention Intelligence Engine](#-retention-intelligence-engine)
- [System Architecture](#-system-architecture)
- [Technology Stack](#-technology-stack)
- [Project Structure](#-project-structure)
- [Installation and Setup](#-installation-and-setup)
- [Environment Configuration](#-environment-configuration)
- [API Endpoints](#-api-endpoints)
- [Demo Credentials](#-demo-credentials)
- [Future Improvements](#-future-improvements)

---

## 🎯 Overview

Customer churn is one of the major challenges faced by subscription-based businesses, particularly telecommunications companies.

Acquiring new customers is often more expensive than retaining existing ones. However, identifying customers who are likely to discontinue their subscriptions before they actually leave remains a challenging task.

ChurnGuard AI addresses this problem through an integrated analytics platform that:

- Predicts customer churn using a trained machine learning model.
- Identifies important customer characteristics associated with churn.
- Provides individual customer risk assessments.
- Simulates different retention strategies using counterfactual predictions.
- Recommends interventions based on estimated risk reduction and intervention cost.
- Provides portfolio-level analytics and downloadable reports.

The system uses the Kaggle Telco Customer Churn dataset containing 7,043 customer records for model development and evaluation.

---

## ✨ Key Features

### 1. Intelligent Customer Churn Prediction

- Calibrated Logistic Regression machine learning pipeline.
- Customer-level churn probability estimation.
- Configurable prediction thresholds.
- Default prediction mode and high-recall retention mode.
- Directional feature attribution explaining factors associated with customer churn.
- Model evaluation through stratified train-test splitting and 5-fold cross-validation.

### 2. Counterfactual Retention Intelligence

An offline retention recommendation engine that evaluates hypothetical customer interventions using the trained ML model.

Available retention strategies include:

- 12-month and 24-month contract offers.
- Fiber care and priority technical support.
- All-in-one retention bundles.
- AutoPay transition incentives.
- VIP loyalty rewards.
- Personalized loyalty check-ins.

Each intervention is evaluated using simulated churn probabilities, estimated risk reduction, and cost penalties.

### 3. Enterprise Analytics Dashboard

- Customer portfolio overview.
- Overall churn and retention statistics.
- High-, medium-, and low-risk customer segmentation.
- Contract and payment-channel analytics.
- Customer behavior visualizations.
- Interactive charts and executive-level KPIs.

### 4. Customer Management & Retention Dossiers

- Centralized customer directory.
- Searchable and filterable customer records.
- Individual customer profiles.
- Billing, service, and subscription information.
- Live prediction recalculation.
- Retention status tracking:
  - PENDING
  - OFFERED
  - ACCEPTED
  - DECLINED

### 5. Guided Prediction Studio

A five-step prediction workflow:

1. Profile – Enter customer information.
2. Usage – Provide service and usage details.
3. Experience – Configure customer experience attributes.
4. Review – Validate customer information.
5. Intelligence – Generate churn predictions and retention recommendations.

### 6. Bulk CSV Data Processing

- Drag-and-drop CSV uploads.
- Dataset schema validation.
- Five-row data preview.
- Missing-column warnings.
- Duplicate customer ID detection.
- Downloadable CSV templates.
- Validation error reports.
- Asynchronous background ML scoring.

### 7. Reporting & Retention Playbooks

- Portfolio risk breakdowns.
- Contract and payment analytics.
- AI-assisted retention playbooks.
- Actionable customer engagement recommendations.
- CSV report exports.
- Printable HTML-to-PDF reports.

---

## 🧠 Machine Learning Architecture

ChurnGuard AI uses a calibrated Logistic Regression pipeline built with scikit-learn.

### Model Development

The Kaggle Telco Customer Churn dataset contains 7,043 customer records.

The development process includes:

1. Data cleaning and preprocessing.
2. Handling missing and inconsistent values.
3. Numerical and categorical feature transformation.
4. Domain-specific feature engineering.
5. Stratified training and testing.
6. Candidate model benchmarking using 5-fold stratified cross-validation.
7. Logistic Regression optimization and probability calibration.
8. Holdout evaluation and decision threshold tuning.

### Candidate Model Comparison

The following classifiers were benchmarked using 5-fold stratified cross-validation on 5,634 training samples.

| Model | Accuracy | Precision | Recall | F1 Score | ROC-AUC |
|---|---:|---:|---:|---:|---:|
| Balanced Logistic Regression | 75.35% | 52.34% | 79.46% | 0.6310 | 0.8479 |
| Random Forest | 76.09% | 53.39% | 78.46% | 0.6353 | 0.8471 |
| HistGradientBoosting | 76.62% | 54.51% | 72.24% | 0.6213 | 0.8330 |
| XGBoost | 75.44% | 52.47% | 79.06% | 0.6307 | 0.8483 |
| **Optimized Logistic Regression** | **80.67%** | **67.44%** | **52.64%** | **0.5906** | **0.8479** |

The optimized Logistic Regression model was selected for its improved classification precision and overall accuracy while maintaining strong probability discrimination.

### Feature Engineering

The custom `TelcoFeatureEngineer` transformer generates 14 domain-specific features alongside the original numerical and categorical attributes.

| Feature Category | Engineered Features |
|---|---|
| Billing Dynamics | billing_ratio, avg_monthly_charges, charge_increase |
| Customer Lifecycle | tenure_years, is_new_customer, is_long_tenure |
| Service Density | streaming_count, security_support_count, total_addon_services |
| Risk Indicators | has_internet, is_fiber_optic, is_month_to_month, is_electronic_check, is_single_senior |

These features help the model capture relationships between customer tenure, billing behavior, service subscriptions, and churn risk.

---

## 📊 Model Performance

The final model was evaluated on a separate stratified holdout test set containing 1,409 records.

### Default Prediction Mode

<details>
<summary><strong>Model v2 — Default Threshold (0.500)</strong></summary>

| Metric | Result |
|---|---:|
| Accuracy | 80.70% |
| Precision | 67.47% |
| Recall | 52.67% |
| F1 Score | 0.5916 |
| ROC-AUC | 0.8466 |
| PR-AUC | 0.6640 |
| Brier Score | 0.1350 |

</details>

### Retention Mode

Retention Mode lowers the classification threshold to prioritize identifying more potentially churning customers.

| Metric | Default Mode | Retention Mode |
|---|---:|---:|
| Threshold | 0.5000 | 0.3378 |
| Accuracy | 80.70% | 77.36% |
| Precision | 67.47% | 55.58% |
| Recall | 52.67% | **73.26%** |
| F1 Score | 0.5916 | **0.6321** |
| ROC-AUC | 0.8466 | 0.8466 |

**Why two prediction modes?**

- Default Mode prioritizes precision, reducing false-positive churn predictions.
- Retention Mode prioritizes recall, identifying more potentially churning customers for proactive intervention.

This allows businesses to choose an operating threshold based on their retention objectives and intervention capacity.

---

## 🔄 Retention Intelligence Engine

One of the distinguishing components of ChurnGuard AI is its counterfactual retention engine.

Implemented in:

`ml/model/retention_engine.py`

Instead of generating generic retention suggestions, the engine evaluates hypothetical interventions by modifying customer attributes and passing the resulting customer profiles through the trained machine learning pipeline.

### How It Works

1. Receives an existing customer profile and predicted churn probability.
2. Generates candidate retention interventions.
3. Simulates the effect of each intervention on customer attributes.
4. Recalculates churn probability using the trained ML model.
5. Measures the estimated risk reduction.
6. Applies intervention cost penalties.
7. Ranks candidate interventions.
8. Generates actionable recommendations and customer engagement scripts.

### Example Output

| Output | Description |
|---|---|
| Original Probability | Predicted churn probability before intervention |
| Simulated Probability | Estimated churn probability after intervention |
| Risk Reduction | Difference between original and simulated probability |
| Urgency Tier | HIGH, MEDIUM, or LOW |
| Recommended Action | Suggested retention intervention |
| Engagement Script | Customer communication suggestion |

**Important:** These are model-based counterfactual estimates, not guaranteed real-world intervention outcomes. Actual retention effectiveness requires validation using real intervention data.

### Offline Architecture

The retention engine operates locally within the Python FastAPI service.

- No external API key is required.
- Uses the trained `churn_model.pkl` artifact.
- Provides deterministic, model-driven recommendations.
- Includes an in-house Node.js rule-based fallback.
- Optional Gemini integration is disabled by default.

---

## 🏗️ System Architecture

ChurnGuard AI follows a modular three-service architecture.

```text
                   CHURNGUARD AI
                         |
             +-----------+-----------+
             |                       |
        React Frontend          User Interface
             |
             | REST API
             v
       Node.js + Express
             |
       +-----+------+
       |            |
       v            v
   PostgreSQL    FastAPI ML
    (Neon)       Microservice
                    |
              +-----+------+
              |            |
              v            v
         Churn Model   Retention Engine
         (sklearn)     (Counterfactual)
              |            |
              +------+-----+
                     |
              Predictions &
             Recommendations
                     |
                     v
              React Dashboard
```

### Architecture Responsibilities

| Service | Responsibility |
|---|---|
| React + Vite | Frontend, dashboards, forms, analytics |
| Node.js + Express | REST APIs, authentication, business logic |
| PostgreSQL + Neon | Persistent users, customers, predictions |
| Python + FastAPI | ML inference and retention intelligence |
| scikit-learn | Classification, probability prediction and calibration |

---

## 🛠️ Technology Stack

### Frontend
- React 18
- JavaScript (ES6+)
- Vite
- React Router
- Recharts
- Axios
- CSS3

### Backend
- Node.js
- Express.js
- JWT Authentication
- RESTful APIs
- Helmet
- CORS
- Rate Limiting

### Machine Learning
- Python
- Pandas
- NumPy
- Scikit-learn
- Joblib
- FastAPI
- Uvicorn
- Logistic Regression
- Probability Calibration
- Feature Engineering
- Stratified Cross-Validation

### Database & Deployment
- PostgreSQL
- Neon Serverless PostgreSQL
- Vercel
- Environment-based configuration

---

## 📁 Project Structure

```text
customer-churn/
│
├── client/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       │   ├── ChartPanel.jsx
│       │   ├── ChurnGauge.jsx
│       │   ├── CustomerTable.jsx
│       │   ├── ManualPredictionForm.jsx
│       │   ├── Navbar.jsx
│       │   ├── PredictionCard.jsx
│       │   ├── Sidebar.jsx
│       │   └── UploadCSV.jsx
│       ├── context/
│       ├── pages/
│       ├── services/
│       ├── utils/
│       ├── App.jsx
│       └── index.css
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   └── server.js
│
├── ml/
│   ├── data/
│   ├── model/
│   │   ├── preprocessing.py
│   │   ├── retention_engine.py
│   │   ├── train_model.py
│   │   ├── churn_model.pkl
│   │   └── model_metadata.json
│   ├── app.py
│   ├── analyze_dataset.py
│   └── requirements.txt
│
└── database/
    ├── README.md
    └── schema.sql
```

---

## ⚙️ Installation and Setup

### Prerequisites

Make sure the following are installed:

- Node.js 18 or later
- Python 3.x
- PostgreSQL or a Neon PostgreSQL account
- Git

### 1. Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd customer-churn
```

### 2. Start the Python ML Service

```bash
cd ml

pip install -r requirements.txt

python -m uvicorn app:app --host 0.0.0.0 --port 8000 --reload
```

The ML service will run at:

`http://localhost:8000`

### 3. Start the Node.js Backend

Open another terminal:

```bash
cd server

npm install

npm run dev
```

The Express backend will run at:

`http://localhost:5000`

### 4. Start the React Frontend

Open another terminal:

```bash
cd client

npm install

npm run dev
```

The frontend will run at:

`http://localhost:3000`

---

## 🔐 Environment Configuration

Create the following environment files.

### Backend — `server/.env`

```env
PORT=5000

DATABASE_URL=postgresql://user:password@host/database?sslmode=require

JWT_SECRET=your_secure_jwt_secret

ML_SERVICE_URL=http://localhost:8000

CLIENT_URL=http://localhost:3000

USE_GEMINI_FALLBACK=false
```

### Frontend — `client/.env`

```env
VITE_API_URL=http://localhost:5000/api
```

Configure the environment variables with your actual database credentials and deployment URLs before running the application.

Never commit `.env` files or production secrets to GitHub.

---

## 🔌 API Endpoints

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Authenticate a user |

### Customers

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/customers` | Retrieve customers |
| GET | `/api/customers/:id` | Retrieve customer details |
| POST | `/api/customers` | Create a customer |

### Predictions

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/predictions` | Retrieve predictions |
| POST | `/api/predictions` | Generate churn prediction |
| POST | `/api/predictions/recalculate/:customerId` | Recalculate customer churn risk |

### ML Service

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | ML service health |
| GET | `/model-info` | Model metadata |
| GET | `/retention-info` | Retention engine information |
| POST | `/predict` | Generate ML predictions |

For interactive API documentation, visit:

`http://localhost:8000/docs`

---

## 🔑 Demo Credentials

The backend includes an idempotent demo seeder for local development.

| Field | Value |
|---|---|
| Email | admin@churnai.com |
| Password | password123 |

**Note:** Demo credentials are intended for development and demonstration only. Do not use default credentials in production.

---

## 🚀 Future Improvements

- Integration of real-time customer behavior data.
- Advanced explainability using SHAP.
- A/B testing framework for retention strategies.
- Model drift monitoring and automated retraining.
- Real-world intervention outcome tracking.
- Advanced customer lifetime value prediction.
- Automated retention campaign optimization.
- Multi-tenant analytics for enterprise customers.

---

## 💡 Project Objective

ChurnGuard AI demonstrates how machine learning can move beyond traditional prediction and support practical business decision-making.

By combining predictive analytics, customer-level explainability, counterfactual intervention simulation, and enterprise dashboards, the platform provides a complete workflow for identifying churn risk and exploring data-driven retention strategies.

<p align="center">
  <strong>Built with Machine Learning, Full-Stack Engineering & Data-Driven Intelligence.</strong>
</p>
