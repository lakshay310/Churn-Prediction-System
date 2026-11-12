const mongoose = require('mongoose')

// ── Schema ────────────────────────────────────────────────────
const customerSchema = new mongoose.Schema(
  {
    customerId: {
      type:     String,
      required: [true, 'customer_id is required.'],
      unique:   true,
      trim:     true,
      index:    true,
    },
    gender:           { type: String, default: null },
    seniorCitizen:    { type: Boolean, default: false },
    partner:          { type: String, default: null },
    dependents:       { type: String, default: null },
    tenure:           { type: Number, default: 0 },
    phoneService:     { type: String, default: null },
    multipleLines:    { type: String, default: null },
    internetService:  { type: String, default: null },
    onlineSecurity:   { type: String, default: null },
    onlineBackup:     { type: String, default: null },
    deviceProtection: { type: String, default: null },
    techSupport:      { type: String, default: null },
    streamingTv:      { type: String, default: null },
    streamingMovies:  { type: String, default: null },
    contract:         { type: String, default: null },
    paperlessBilling: { type: String, default: null },
    paymentMethod:    { type: String, default: null },
    monthlyCharges:   { type: Number, default: 0 },
    totalCharges:     { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
)

const CustomerModel = mongoose.model('Customer', customerSchema)

// ── Helper: format a Mongoose document to a plain JS object ───
function formatCustomer(doc) {
  if (!doc) return null
  const obj = doc.toObject ? doc.toObject() : doc
  return {
    id:               obj._id,
    customerId:       obj.customerId,
    gender:           obj.gender,
    seniorCitizen:    obj.seniorCitizen,
    partner:          obj.partner,
    dependents:       obj.dependents,
    tenure:           obj.tenure,
    monthlyCharges:   obj.monthlyCharges,
    totalCharges:     obj.totalCharges,
    phoneService:     obj.phoneService,
    multipleLines:    obj.multipleLines,
    internetService:  obj.internetService,
    onlineSecurity:   obj.onlineSecurity,
    onlineBackup:     obj.onlineBackup,
    deviceProtection: obj.deviceProtection,
    techSupport:      obj.techSupport,
    streamingTv:      obj.streamingTv,
    streamingMovies:  obj.streamingMovies,
    contract:         obj.contract,
    paperlessBilling: obj.paperlessBilling,
    paymentMethod:    obj.paymentMethod,
    createdAt:        obj.createdAt,
    updatedAt:        obj.updatedAt,
    // Prediction fields (joined via aggregate in controller or attached manually)
    predictionId:     obj.predictionId     ?? null,
    churnProbability: obj.churnProbability ?? null,
    prediction:       obj.prediction       ?? null,
    riskLevel:        obj.riskLevel        ?? null,
    modelVersion:     obj.modelVersion     ?? null,
    importantFactors: obj.importantFactors ?? null,
    predictionDate:   obj.predictionDate   ?? null,
    retentionRecommendation: obj.retentionRecommendation ?? null,
  }
}

// ── Model API (same method signatures as old pg version) ───────
const Customer = {
  // ── List with pagination, search, risk and churn filters ──────
  async findAll({ page = 1, limit = 20, search = '', risk = '', churn = '' } = {}) {
    const skip = (page - 1) * limit

    // Build the match filter for customer fields
    const matchCustomer = {}
    if (search) {
      const regex = new RegExp(search, 'i')
      matchCustomer.$or = [{ name: regex }, { customerId: regex }]
    }

    // We need to join with the latest prediction per customer for risk/churn filters
    // Use an aggregation pipeline
    const pipeline = [
      { $match: matchCustomer },

      // Lookup the latest prediction for each customer
      {
        $lookup: {
          from:     'predictions',
          let:      { custId: '$_id' },
          pipeline: [
            { $match: { $expr: { $eq: ['$customerId', '$$custId'] } } },
            { $sort:  { createdAt: -1 } },
            { $limit: 1 },
          ],
          as: 'latestPrediction',
        },
      },

      // Flatten the array into a single object (or null)
      {
        $addFields: {
          pred: { $arrayElemAt: ['$latestPrediction', 0] },
        },
      },
    ]

    // Apply risk and churn filters on the joined prediction
    const predMatch = {}
    if (risk && ['LOW', 'MEDIUM', 'HIGH'].includes(risk.toUpperCase())) {
      predMatch['pred.riskLevel'] = risk.toUpperCase()
    }
    if (churn && ['Yes', 'No'].includes(churn)) {
      predMatch['pred.prediction'] = churn
    }
    if (Object.keys(predMatch).length > 0) {
      pipeline.push({ $match: predMatch })
    }

    // Count total before pagination
    const countPipeline = [...pipeline, { $count: 'total' }]
    const countResult   = await CustomerModel.aggregate(countPipeline)
    const total = countResult[0]?.total ?? 0

    // Add pagination + projection
    pipeline.push(
      { $sort: { createdAt: -1 } },
      { $skip: skip },
      { $limit: limit },
      {
        $project: {
          _id:              1,
          customerId:       1,
          name:             1,
          gender:           1,
          age:              1,
          tenure:           1,
          monthlyCharges:   1,
          totalCharges:     1,
          contract:         1,
          paymentMethod:    1,
          internetService:  1,
          phoneService:     1,
          techSupport:      1,
          onlineSecurity:   1,
          createdAt:        1,
          updatedAt:        1,
          predictionId:     '$pred._id',
          churnProbability: '$pred.churnProbability',
          prediction:       '$pred.prediction',
          riskLevel:        '$pred.riskLevel',
          modelVersion:     '$pred.modelVersion',
          importantFactors: '$pred.importantFactors',
          retentionRecommendation: '$pred.retentionRecommendation',
          predictionDate:   '$pred.createdAt',
        },
      }
    )

    const docs = await CustomerModel.aggregate(pipeline)

    return {
      customers: docs.map((d) => formatCustomer({ toObject: () => d })),
      total,
    }
  },

  // ── Single customer with latest prediction ────────────────────
  async findById(id) {
    // id may be a Mongo ObjectId string or a business customerId string
    let doc

    // Try numeric MongoDB ObjectId first
    const mongoose = require('mongoose')
    if (mongoose.Types.ObjectId.isValid(id)) {
      const pipeline = [
        { $match: { _id: new mongoose.Types.ObjectId(id) } },
        {
          $lookup: {
            from:     'predictions',
            let:      { custId: '$_id' },
            pipeline: [
              { $match: { $expr: { $eq: ['$customerId', '$$custId'] } } },
              { $sort:  { createdAt: -1 } },
              { $limit: 1 },
            ],
            as: 'latestPrediction',
          },
        },
        { $addFields: { pred: { $arrayElemAt: ['$latestPrediction', 0] } } },
        {
          $project: {
            _id: 1, customerId: 1, name: 1, gender: 1, age: 1, tenure: 1,
            monthlyCharges: 1, totalCharges: 1, contract: 1, paymentMethod: 1,
            internetService: 1, phoneService: 1, multipleLines: 1,
            onlineSecurity: 1, onlineBackup: 1, deviceProtection: 1, techSupport: 1,
            streamingTv: 1, streamingMovies: 1, paperlessBilling: 1,
            seniorCitizen: 1, partner: 1, dependents: 1,
            createdAt: 1, updatedAt: 1,
            predictionId: '$pred._id',
            churnProbability: '$pred.churnProbability',
            prediction: '$pred.prediction',
            riskLevel: '$pred.riskLevel',
            modelVersion: '$pred.modelVersion',
            importantFactors: '$pred.importantFactors',
            retentionRecommendation: '$pred.retentionRecommendation',
            predictionDate: '$pred.createdAt',
          },
        },
      ]
      const results = await CustomerModel.aggregate(pipeline)
      doc = results[0]
    }

    // Fallback: try by business customerId string
    if (!doc) {
      doc = await CustomerModel.findOne({ customerId: id }).lean()
    }

    return doc ? formatCustomer({ toObject: () => doc }) : null
  },

  // ── Create a new customer ─────────────────────────────────────
  async create(data) {
    const doc = await CustomerModel.create(data)
    return formatCustomer(doc)
  },

  // ── Update an existing customer ───────────────────────────────
  async update(id, data) {
    const mongoose = require('mongoose')
    const filter   = mongoose.Types.ObjectId.isValid(id)
      ? { _id: id }
      : { customerId: id }

    const doc = await CustomerModel.findOneAndUpdate(
      filter,
      { $set: data },
      { new: true, runValidators: true }
    )
    return doc ? formatCustomer(doc) : null
  },

  // ── Delete a customer (also remove related predictions) ───────
  async delete(id) {
    const mongoose    = require('mongoose')
    const Prediction  = require('./Prediction')
    const filter      = mongoose.Types.ObjectId.isValid(id)
      ? { _id: id }
      : { customerId: id }

    const doc = await CustomerModel.findOneAndDelete(filter)
    if (doc) {
      // Also delete related predictions
      const PredModel = mongoose.model('Prediction')
      await PredModel.deleteMany({ customerId: doc._id })
    }
    return doc ? true : false
  },

  // ── Upsert by business customerId (used by CSV upload) ────────
  async upsertByCustomerId(data) {
    const { customerId, ...rest } = data

    // camelCase keys come from normalizeRow in uploadController
    const result = await CustomerModel.findOneAndUpdate(
      { customerId },
      { $set: { customerId, ...rest } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )

    // Determine if it was an insert or an update
    // Mongoose doesn't give us this directly, so check createdAt ≈ updatedAt
    const isNew = Math.abs(
      new Date(result.createdAt).getTime() - new Date(result.updatedAt).getTime()
    ) < 1000

    return { customer: formatCustomer(result), isNew }
  },

  // ── Dashboard stats (customers only) ─────────────────────────
  async getStats() {
    const total = await CustomerModel.countDocuments()
    const avgMonthly = await CustomerModel.aggregate([
      { $group: { _id: null, avg: { $avg: '$monthlyCharges' } } },
    ])
    return {
      totalCustomers:  total,
      avgMonthlyCharge: avgMonthly[0]?.avg || 0,
    }
  },
}

module.exports = Customer
