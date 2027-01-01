const { Pool } = require('pg')
const { attachDatabasePool } = require('@vercel/functions')

const globalCache = globalThis.__churnGuardPgCache || {
  pool: null,
  connectionString: null,
  connected: false,
  schemaReady: false,
  connectPromise: null,
}
globalThis.__churnGuardPgCache = globalCache

function getConnectionString() {
  const connectionString =
    process.env.DATABASE_URL_POOLED ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.DATABASE_URL_UNPOOLED ||
    process.env.POSTGRES_URL_NON_POOLING

  if (connectionString) {
    if (
      process.env.NODE_ENV === 'production' &&
      /(?:localhost|127\.0\.0\.1|\[::1\])/i.test(connectionString)
    ) {
      throw new Error(
        'A hosted PostgreSQL URL is required in production. Configure DATABASE_URL in Vercel; localhost is not reachable from a Vercel Function.'
      )
    }
    return connectionString
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'DATABASE_URL is not configured. Add a hosted PostgreSQL connection string to the Vercel project environment variables.'
    )
  }

  return 'postgresql://postgres:postgres@localhost:5432/churn_prediction'
}

function buildSslConfig(connectionString) {
  if (!connectionString || connectionString.includes('sslmode=disable')) {
    return false
  }
  const isLocal =
    connectionString.includes('localhost') ||
    connectionString.includes('127.0.0.1')
  if (isLocal && !connectionString.includes('sslmode=require')) {
    return false
  }
  return { rejectUnauthorized: false }
}

function getPool() {
  const connectionString = getConnectionString()

  if (globalCache.pool && globalCache.connectionString === connectionString) {
    return globalCache.pool
  }

  const pool = new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 10000,
    ssl: buildSslConfig(connectionString),
  })

  pool.on('error', (err) => {
    console.error('  ⚠️   PostgreSQL pool error:', err.message)
    globalCache.connected = false
  })

  attachDatabasePool(pool)

  globalCache.pool = pool
  globalCache.connectionString = connectionString
  globalCache.connected = false
  globalCache.schemaReady = false

  return pool
}

const SCHEMA_SQL = `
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

CREATE INDEX IF NOT EXISTS idx_users_email ON users (LOWER(email));

CREATE TABLE IF NOT EXISTS customers (
  id                  SERIAL PRIMARY KEY,
  customer_id         VARCHAR(50)   NOT NULL UNIQUE,
  name                VARCHAR(150),
  gender              VARCHAR(20),
  age                 INT,
  senior_citizen      BOOLEAN       DEFAULT FALSE,
  partner             VARCHAR(10),
  dependents          VARCHAR(10),
  tenure              INT           DEFAULT 0,
  monthly_charges     DECIMAL(10,2) DEFAULT 0.00,
  total_charges       DECIMAL(10,2) DEFAULT 0.00,
  phone_service       VARCHAR(10),
  multiple_lines      VARCHAR(30),
  internet_service    VARCHAR(30),
  online_security     VARCHAR(30),
  online_backup       VARCHAR(30),
  device_protection   VARCHAR(30),
  tech_support        VARCHAR(30),
  streaming_tv        VARCHAR(30),
  streaming_movies    VARCHAR(30),
  contract            VARCHAR(30),
  paperless_billing   VARCHAR(10),
  payment_method      VARCHAR(50),
  created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customers_customer_id ON customers(customer_id);
CREATE INDEX IF NOT EXISTS idx_customers_contract    ON customers(contract);
CREATE INDEX IF NOT EXISTS idx_customers_tenure      ON customers(tenure);
CREATE INDEX IF NOT EXISTS idx_customers_name        ON customers(name);

CREATE TABLE IF NOT EXISTS predictions (
  id                       SERIAL PRIMARY KEY,
  customer_id              INT           NOT NULL
                           REFERENCES customers(id) ON DELETE CASCADE,
  churn_probability        DECIMAL(5,4)  NOT NULL,
  prediction               VARCHAR(5)    NOT NULL
                           CHECK (prediction IN ('Yes', 'No')),
  risk_level               VARCHAR(10)   NOT NULL
                           CHECK (risk_level IN ('LOW', 'MEDIUM', 'HIGH')),
  model_version            VARCHAR(20)   DEFAULT 'v2',
  important_factors        JSONB         NOT NULL DEFAULT '[]'::jsonb,
  retention_recommendation JSONB,
  created_at               TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

ALTER TABLE predictions
  ADD COLUMN IF NOT EXISTS model_version VARCHAR(20) DEFAULT 'v2';

ALTER TABLE predictions
  ADD COLUMN IF NOT EXISTS important_factors JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE predictions
  ADD COLUMN IF NOT EXISTS retention_recommendation JSONB;

CREATE INDEX IF NOT EXISTS idx_predictions_customer_id ON predictions(customer_id);
CREATE INDEX IF NOT EXISTS idx_predictions_risk_level  ON predictions(risk_level);
CREATE INDEX IF NOT EXISTS idx_predictions_prediction  ON predictions(prediction);
CREATE INDEX IF NOT EXISTS idx_predictions_created_at  ON predictions(created_at DESC);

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
`

async function initSchema(pool) {
  if (globalCache.schemaReady) return
  await pool.query(SCHEMA_SQL)
  globalCache.schemaReady = true
}

const connectDB = async () => {
  const pool = getPool()

  if (globalCache.connected && globalCache.schemaReady) {
    return pool
  }

  if (!globalCache.connectPromise) {
    globalCache.connectPromise = (async () => {
      try {
        await pool.query('SELECT 1')
        await initSchema(pool)
        globalCache.connected = true
        console.log('  ✅  PostgreSQL connected & schema verified')
        return pool
      } catch (err) {
        globalCache.connected = false
        globalCache.connectPromise = null
        console.error('  ❌  PostgreSQL connection failed:', err.message)
        throw err
      }
    })()
  }

  return globalCache.connectPromise
}

async function query(text, params = []) {
  const pool = getPool()
  const result = await pool.query(text, params)
  globalCache.connected = true
  return result
}

function getDbStatus() {
  return globalCache.connected
}

module.exports = {
  connectDB,
  getPool,
  query,
  getDbStatus,
}
