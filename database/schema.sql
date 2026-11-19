-- ============================================================
-- Customer Churn Prediction Database Schema
-- PostgreSQL
-- Run: psql -U postgres -d churn_prediction -f database/schema.sql
-- ============================================================

-- Create the database if running standalone (comment out if already created)
-- CREATE DATABASE churn_prediction;

-- ────────────────────────────────────────────────────────────
-- Extensions
-- ────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ────────────────────────────────────────────────────────────
-- USERS
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(100)  NOT NULL,
  email         VARCHAR(150)  NOT NULL UNIQUE,
  password_hash TEXT          NOT NULL,
  role          VARCHAR(20)   NOT NULL DEFAULT 'analyst'
                              CHECK (role IN ('admin', 'analyst')),
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- ────────────────────────────────────────────────────────────
-- CUSTOMERS
-- Modelled after the Telco Customer Churn dataset.
-- Optional service fields are nullable so the schema works
-- with different future datasets too.
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS customers (
  id                  SERIAL PRIMARY KEY,
  customer_id         VARCHAR(50)   NOT NULL UNIQUE,  -- business key e.g. "CUST001"
  name                VARCHAR(150),
  gender              VARCHAR(10),                    -- Male / Female / Other
  age                 INT,
  senior_citizen      BOOLEAN       DEFAULT FALSE,
  partner             VARCHAR(5),                     -- Yes / No
  dependents          VARCHAR(5),                     -- Yes / No

  -- Tenure & billing
  tenure              INT           DEFAULT 0,        -- months
  monthly_charges     DECIMAL(10,2) DEFAULT 0.00,
  total_charges       DECIMAL(10,2) DEFAULT 0.00,

  -- Phone services
  phone_service       VARCHAR(5),                     -- Yes / No
  multiple_lines      VARCHAR(20),                    -- Yes / No / No phone service

  -- Internet services
  internet_service    VARCHAR(30),                    -- DSL / Fiber optic / No
  online_security     VARCHAR(30),
  online_backup       VARCHAR(30),
  device_protection   VARCHAR(30),
  tech_support        VARCHAR(30),
  streaming_tv        VARCHAR(30),
  streaming_movies    VARCHAR(30),

  -- Contract & payment
  contract            VARCHAR(30),                    -- Month-to-month / One year / Two year
  paperless_billing   VARCHAR(5),                     -- Yes / No
  payment_method      VARCHAR(50),                    -- Electronic check / Mailed check / etc.

  -- Metadata
  created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customers_customer_id  ON customers(customer_id);
CREATE INDEX IF NOT EXISTS idx_customers_contract     ON customers(contract);
CREATE INDEX IF NOT EXISTS idx_customers_tenure       ON customers(tenure);
CREATE INDEX IF NOT EXISTS idx_customers_name         ON customers(name);

-- ────────────────────────────────────────────────────────────
-- PREDICTIONS
-- A customer can have multiple prediction records (different
-- model versions or re-predictions over time).
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS predictions (
  id                  SERIAL PRIMARY KEY,
  customer_id         INT           NOT NULL
                      REFERENCES customers(id) ON DELETE CASCADE,
  churn_probability   DECIMAL(5,4)  NOT NULL,         -- 0.0000 – 1.0000
  prediction          VARCHAR(5)    NOT NULL
                      CHECK (prediction IN ('Yes', 'No')),
  risk_level          VARCHAR(10)   NOT NULL
                      CHECK (risk_level IN ('LOW', 'MEDIUM', 'HIGH')),
  model_version       VARCHAR(20)   DEFAULT 'v1',
  important_factors   JSONB,                          -- array of strings from ML service
  created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_predictions_customer_id    ON predictions(customer_id);
CREATE INDEX IF NOT EXISTS idx_predictions_risk_level     ON predictions(risk_level);
CREATE INDEX IF NOT EXISTS idx_predictions_prediction     ON predictions(prediction);
CREATE INDEX IF NOT EXISTS idx_predictions_created_at     ON predictions(created_at DESC);

-- ────────────────────────────────────────────────────────────
-- Auto-update updated_at via trigger function
-- ────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_users_updated_at'
  ) THEN
    CREATE TRIGGER trg_users_updated_at
      BEFORE UPDATE ON users
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_customers_updated_at'
  ) THEN
    CREATE TRIGGER trg_customers_updated_at
      BEFORE UPDATE ON customers
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;
END;
$$;
