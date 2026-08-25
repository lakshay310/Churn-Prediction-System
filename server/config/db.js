const mongoose = require('mongoose')

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/churn_prediction'

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(MONGODB_URI, {
      // These options are the recommended defaults for Mongoose 8
      serverSelectionTimeoutMS: 5000,  // Fail fast if MongoDB is not running
      socketTimeoutMS: 45000,
    })

    console.log(`  ✅  MongoDB connected → ${conn.connection.host}/${conn.connection.name}`)
  } catch (err) {
    console.error('  ❌  MongoDB connection failed:', err.message)
    process.exit(1)  // Exit — nothing can work without a database
  }
}

// Listen for connection events after initial connect
mongoose.connection.on('disconnected', () => {
  console.warn('  ⚠️   MongoDB disconnected.')
})

mongoose.connection.on('reconnected', () => {
  console.log('  ✅  MongoDB reconnected.')
})

module.exports = connectDB
