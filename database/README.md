# Database Documentation (Neon PostgreSQL)
---

## 🚀 Connection Details

| Property | Value |
|---|---|
| **Provider** | Neon PostgreSQL (or any PostgreSQL 14+ instance) |
| **Environment Variable** | `DATABASE_URL` *(also supports `DATABASE_URL_POOLED` / `POSTGRES_URL`)* |
| **Local Default URI** | `postgresql://postgres:postgres@localhost:5432/churn_prediction` |
| **Driver** | `pg` (`node-postgres` `Pool` with `@vercel/functions` `attachDatabasePool`) |

---

## ☁️ How to Connect to Neon PostgreSQL

1. Open the [Neon Console](https://console.neon.tech) or add the **Neon** integration in your Vercel Project (**Storage → Browse Marketplace → Neon**).
2. Copy the **Pooled connection string** (`postgresql://<user>:<password>@<endpoint>-pooler.<region>.aws.neon.tech/<db>?sslmode=require`).
3. Add it to:
   - `server/.env` as `DATABASE_URL=...` for local development
   - **Vercel Project Settings → Environment Variables** as `DATABASE_URL` (auto-provisioned if added via Vercel Marketplace)

For Vercel deployments, make sure the variable is enabled for every environment you use (Production and Preview, if applicable), then redeploy. The value must be the hosted database's pooled connection string, not the local example below. Vercel Functions cannot connect to `localhost:5432`.

If the backend logs `ECONNREFUSED 127.0.0.1:5432`, `DATABASE_URL` is missing from that deployment or still points to a local database. Configure it in the Vercel project settings, then redeploy the backend.

---

## 📁 Tables & Schema Structure

### 1. `users`
Stores system accounts for analysts and administrators.
- `id`: `SERIAL PRIMARY KEY`
- `name`: `VARCHAR(100)`
- `email`: `VARCHAR(150)` (`UNIQUE`)
- `password_hash`: `TEXT` (Bcrypt hashed, 12 salt rounds)
- `role`: `VARCHAR(20)` (`'admin'` | `'analyst'`)
- `created_at`, `updated_at`: `TIMESTAMPTZ`

### 2. `customers`
Stores customer demographic and service profiles.
- `id`: `SERIAL PRIMARY KEY`
- `customer_id`: `VARCHAR(50)` (`UNIQUE`, business identifier e.g. `'CUST-0001'`)
- `name`: `VARCHAR(150)`
- `gender`: `VARCHAR(20)`
- `age`: `INT`
- `senior_citizen`: `BOOLEAN`
- `partner`: `VARCHAR(10)` (`'Yes'` | `'No'`)
- `dependents`: `VARCHAR(10)` (`'Yes'` | `'No'`)
- `tenure`: `INT` (months)
- `phone_service`, `multiple_lines`: `VARCHAR`
- `internet_service` (`'DSL'` | `'Fiber optic'` | `'No'`), `online_security`, `online_backup`, `device_protection`, `tech_support`, `streaming_tv`, `streaming_movies`: `VARCHAR`
- `contract`: `VARCHAR(30)` (`'Month-to-month'` | `'One year'` | `'Two year'`)
- `paperless_billing`: `VARCHAR(10)` (`'Yes'` | `'No'`)
- `payment_method`: `VARCHAR(50)`
- `monthly_charges`, `total_charges`: `DECIMAL(10,2)`
- `created_at`, `updated_at`: `TIMESTAMPTZ`

### 3. `predictions`
Stores ML-based churn predictions, explainability factors, and retention recommendations.
- `id`: `SERIAL PRIMARY KEY`
- `customer_id`: `INT` (`REFERENCES customers(id) ON DELETE CASCADE`)
- `churn_probability`: `DECIMAL(5,4)` (`0.0000` to `1.0000`)
- `prediction`: `VARCHAR(5)` (`'Yes'` | `'No'`)
- `risk_level`: `VARCHAR(10)` (`'HIGH'` | `'MEDIUM'` | `'LOW'`)
- `model_version`: `VARCHAR(20)` (e.g., `'v2'`)
- `important_factors`: `JSONB` (array of contributing feature strings)
- `retention_recommendation`: `JSONB` (prescriptive offer, simulated impact, outreach script, `retentionStatus`, `retentionNotes`)
- `created_at`: `TIMESTAMPTZ`

---

## ⚡ Auto-Initialization

You can run [schema.sql](file:///c:/Users/Lakshay%20Jain/Desktop/customer-churn/database/schema.sql) manually with `psql`, or simply start the backend: `server/config/db.js` idempotently creates all tables, indexes, and triggers automatically on connection, and `server/config/seedAdmin.js` seeds the default demo account and 20 sample customers with predictions.
