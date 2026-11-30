/**
 * Mock Data — Isolated from real API calls.
 * Replace or disable these by connecting the real backend.
 * All mock data conforms to the same shape as real API responses.
 *
 * Customers: 8 realistic Indian telecom users (Fiber + Mobile, Prepaid + Postpaid)
 * Dashboard stats tuned to match the actual 8-customer sample.
 */

export const MOCK_CUSTOMERS = [
  {
    id: 1, customerId: 'JF-2024-0048', name: 'Rahul Sharma', gender: 'Male', age: 28,
    tenure: 3, monthlyCharges: 999, totalCharges: 2997,
    serviceType: 'fiber', provider: 'Jio Fiber',
    contract: 'Monthly', paymentMethod: 'UPI',
    internetService: 'Fiber optic', techSupport: 'No', onlineSecurity: 'No',
    churnProbability: 0.86, riskLevel: 'HIGH', prediction: 'Yes',
  },
  {
    id: 2, customerId: 'AX-2022-1193', name: 'Priya Patel', gender: 'Female', age: 34,
    tenure: 26, monthlyCharges: 699, totalCharges: 18174,
    serviceType: 'fiber', provider: 'Airtel Xstream',
    contract: 'Annual', paymentMethod: 'Credit card',
    internetService: 'Fiber optic', techSupport: 'Yes', onlineSecurity: 'Yes',
    churnProbability: 0.17, riskLevel: 'LOW', prediction: 'No',
  },
  {
    id: 3, customerId: 'AT-2023-4421', name: 'Sunita Reddy', gender: 'Female', age: 23,
    tenure: 4, monthlyCharges: 299, totalCharges: 1196,
    serviceType: 'mobile', mobileProvider: 'Airtel',
    connectionType: 'prepaid', rechargeAmount: 299, validity: 28, dataPerDay: 2,
    contract: 'Prepaid', paymentMethod: 'UPI',
    churnProbability: 0.71, riskLevel: 'HIGH', prediction: 'Yes',
  },
  {
    id: 4, customerId: 'AT-2021-0837', name: 'Vikram Singh', gender: 'Male', age: 39,
    tenure: 42, monthlyCharges: 499, totalCharges: 20958,
    serviceType: 'mobile', mobileProvider: 'Airtel',
    connectionType: 'postpaid', monthlyBill: 499, postpaidPlanType: 'Family / Multi-SIM',
    contract: 'Postpaid', paymentMethod: 'Credit card',
    churnProbability: 0.13, riskLevel: 'LOW', prediction: 'No',
  },
  {
    id: 5, customerId: 'JI-2023-7752', name: 'Ankit Gupta', gender: 'Male', age: 25,
    tenure: 14, monthlyCharges: 239, totalCharges: 3346,
    serviceType: 'mobile', mobileProvider: 'Jio',
    connectionType: 'prepaid', rechargeAmount: 239, validity: 28, dataPerDay: 1.5,
    contract: 'Prepaid', paymentMethod: 'UPI',
    churnProbability: 0.24, riskLevel: 'LOW', prediction: 'No',
  },
  {
    id: 6, customerId: 'VI-2023-3318', name: 'Meera Joshi', gender: 'Female', age: 30,
    tenure: 9, monthlyCharges: 199, totalCharges: 1791,
    serviceType: 'mobile', mobileProvider: 'Vi (Vodafone Idea)',
    connectionType: 'prepaid', rechargeAmount: 199, validity: 28, dataPerDay: 1,
    contract: 'Prepaid', paymentMethod: 'Paytm Wallet',
    churnProbability: 0.79, riskLevel: 'HIGH', prediction: 'Yes',
  },
  {
    id: 7, customerId: 'VI-2022-0091', name: 'Ravi Kumar', gender: 'Male', age: 44,
    tenure: 20, monthlyCharges: 599, totalCharges: 11980,
    serviceType: 'mobile', mobileProvider: 'Vi (Vodafone Idea)',
    connectionType: 'postpaid', monthlyBill: 599, postpaidPlanType: 'Individual',
    contract: 'Postpaid', paymentMethod: 'Bank transfer',
    churnProbability: 0.62, riskLevel: 'HIGH', prediction: 'Yes',
  },
  {
    id: 8, customerId: 'JF-2021-5504', name: 'Anjali Desai', gender: 'Female', age: 36,
    tenure: 31, monthlyCharges: 849, totalCharges: 26319,
    serviceType: 'fiber', provider: 'Jio Fiber',
    contract: 'Quarterly', paymentMethod: 'Bank transfer',
    internetService: 'Fiber optic', techSupport: 'Yes', onlineSecurity: 'Yes',
    churnProbability: 0.28, riskLevel: 'MEDIUM', prediction: 'No',
  },
];

export const MOCK_DASHBOARD_STATS = {
  totalCustomers: 8,
  highRisk: 3,
  mediumRisk: 1,
  lowRisk: 4,
  overallChurnRate: 0.375,    // 3/8 predicted to churn
  avgChurnProbability: 0.45,
  revenueAtRisk: 62760,       // ₹ sum of monthly charges for HIGH risk × 12
};

export const MOCK_CHURN_DISTRIBUTION = [
  { name: 'Likely to Churn', value: 3, color: '#ef4444' },
  { name: 'Likely to Stay', value: 5, color: '#10b981' },
];

export const MOCK_RISK_DISTRIBUTION = [
  { name: 'High Risk',   value: 3, fill: '#ef4444' },
  { name: 'Medium Risk', value: 1, fill: '#f59e0b' },
  { name: 'Low Risk',    value: 4, fill: '#10b981' },
];

export const MOCK_MONTHLY_TREND = [
  { month: 'Mar', churnRate: 41.2, customers: 6 },
  { month: 'Apr', churnRate: 33.3, customers: 6 },
  { month: 'May', churnRate: 50.0, customers: 6 },
  { month: 'Jun', churnRate: 37.5, customers: 8 },
  { month: 'Jul', churnRate: 37.5, customers: 8 },
  { month: 'Aug', churnRate: 37.5, customers: 8 },
];

export const MOCK_CONTRACT_DISTRIBUTION = [
  { name: 'Prepaid',  value: 3 },
  { name: 'Postpaid', value: 2 },
  { name: 'Monthly',  value: 1 },
  { name: 'Quarterly', value: 1 },
  { name: 'Annual',   value: 1 },
];

export const MOCK_TENURE_DISTRIBUTION = [
  { range: '0-6m',  customers: 1 },
  { range: '7-12m', customers: 1 },
  { range: '13-24m', customers: 2 },
  { range: '25-36m', customers: 3 },
  { range: '37-48m', customers: 1 },
];

export const MOCK_REPORTS = {
  totalCustomers: 8,
  churnRate: 0.375,
  highRisk: 3,
  mediumRisk: 1,
  lowRisk: 4,
  revenueAtRisk: 62760,    // ₹
  avgMonthlyCharge: 548,   // ₹ average across all 8 customers
  trend: MOCK_MONTHLY_TREND,
};
