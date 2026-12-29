const mongoose = require('mongoose')

const globalCache = globalThis.__churnGuardMongoose || {
  conn: null,
  promise: null,
}
globalThis.__churnGuardMongoose = globalCache

if (!globalThis.__churnGuardMongooseEventsBound) {
  globalThis.__churnGuardMongooseEventsBound = true

  mongoose.connection.on('disconnected', () => {
    console.warn('  ⚠️   MongoDB disconnected.')
  })

  mongoose.connection.on('reconnected', () => {
    console.log('  ✅  MongoDB reconnected.')
  })
}

const connectDB = async () => {
  if (mongoose.connection.readyState === 1 && globalCache.conn) {
    return globalCache.conn
  }

  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/churn_prediction'

  if (!globalCache.promise) {
    globalCache.promise = mongoose
      .connect(mongoUri, {
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      })
      .then((conn) => {
        globalCache.conn = conn
        console.log(`  ✅  MongoDB connected → ${conn.connection.host}/${conn.connection.name}`)
        return conn
      })
      .catch((err) => {
        globalCache.promise = null
        console.error('  ❌  MongoDB connection failed:', err.message)
        throw err
      })
  }

  return globalCache.promise
}

module.exports = connectDB
