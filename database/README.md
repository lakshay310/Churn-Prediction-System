# Database Documentation (MongoDB & MongoDB Compass)
---

## 🚀 Connection Details

| Property | Value |
|---|---|
| **Default URI** | `mongodb://localhost:27017/churn_prediction` |
| **Database Name** | `churn_prediction` |
| **ODM** | `mongoose` (v8.x) |

---

## 🧭 How to Connect via MongoDB Compass

1. Open **MongoDB Compass**.
2. In the **New Connection** screen, paste the connection string:
   ```text
   mongodb://localhost:27017
   ```
3. Click **Connect**.
4. In the left sidebar, navigate to the `churn_prediction` database.

---

## 📁 Collections & Schema Structure

### 1. `users`
Stores system accounts for analysts and administrators.
- `_id`: ObjectId (Primary key)
- `name`: String (2–100 chars)
- `email`: String (Unique index, lowercase)
- `passwordHash`: String (Bcrypt hashed, 12 salt rounds)
- `role`: String (`'admin'` | `'analyst'`)
- `createdAt`, `updatedAt`: Date (Timestamps)

### 2. `customers`
Stores customer demographic and service profiles.
- `_id`: ObjectId (Primary key)
- `customerId`: String (Unique index, business customer identifier e.g., `'7590-VHVEG'`)
- `name`: String
- `gender`: String (`'Male'` | `'Female'`)
- `age`: Number
- `seniorCitizen`: Boolean
- `partner`: String (`'Yes'` | `'No'`)
- `dependents`: String (`'Yes'` | `'No'`)
- `tenure`: Number (months)
- `phoneService`: String
- `multipleLines`: String
- `internetService`: String (`'DSL'` | `'Fiber optic'` | `'No'`)
- `onlineSecurity`, `onlineBackup`, `deviceProtection`, `techSupport`: String
- `streamingTv`, `streamingMovies`: String
- `contract`: String (`'Month-to-month'` | `'One year'` | `'Two year'`)
- `paperlessBilling`: String (`'Yes'` | `'No'`)
- `paymentMethod`: String (`'Electronic check'`, `'Mailed check'`, `'Bank transfer'`, `'Credit card'`)
- `monthlyCharges`: Number
- `totalCharges`: Number
- `createdAt`, `updatedAt`: Date (Timestamps)

### 3. `predictions`
Stores ML-based churn predictions and risk assessments.
- `_id`: ObjectId (Primary key)
- `customerId`: ObjectId (Reference to `customers._id`, indexed)
- `churnProbability`: Number (0.0 to 1.0)
- `prediction`: String (`'Yes'` | `'No'`)
- `riskLevel`: String (`'HIGH'` | `'MEDIUM'` | `'LOW'`)
- `modelVersion`: String (e.g., `'v1'`)
- `importantFactors`: Array of Strings (Top contributing feature factors)
- `createdAt`, `updatedAt`: Date (Timestamps)

---

## ⚡ Auto-Initialization

MongoDB and Mongoose are schema-driven in application code. The database `churn_prediction` and all collections (`users`, `customers`, `predictions`) and unique indexes will be created automatically the moment the backend writes documents.
