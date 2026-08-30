const mongoose = require('mongoose')
const bcrypt    = require('bcryptjs')

// ── Schema ────────────────────────────────────────────────────
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required.'],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,  // Never returned by default — must explicitly request
    },
    role: {
      type: String,
      enum: ['admin', 'analyst'],
      default: 'analyst',
    },
  },
  {
    timestamps: true,  // Adds createdAt and updatedAt automatically
  }
)

// ── Indexes ───────────────────────────────────────────────────
userSchema.index({ email: 1 }, { unique: true })

// ── Model methods (mirror the old pg-based API) ───────────────
const UserModel = mongoose.model('User', userSchema)

const User = {
  // Find by email — include passwordHash for login verification
  async findByEmail(email) {
    return UserModel
      .findOne({ email: email.toLowerCase().trim() })
      .select('+passwordHash')
      .lean()
  },

  // Find by MongoDB _id — used by authMiddleware
  async findById(id) {
    return UserModel
      .findById(id)
      .select('-passwordHash')
      .lean()
  },

  // Create a new user, hash password, return safe object (no hash)
  async create({ name, email, password, role = 'analyst' }) {
    const SALT_ROUNDS  = 12
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS)
    const user = await UserModel.create({
      name,
      email: email.toLowerCase().trim(),
      passwordHash,
      role,
    })
    // Return without passwordHash
    return {
      id:        user._id,
      name:      user.name,
      email:     user.email,
      role:      user.role,
      createdAt: user.createdAt,
    }
  },

  // Compare plain text password against stored hash
  async verifyPassword(plainPassword, hash) {
    return bcrypt.compare(plainPassword, hash)
  },
}

module.exports = User
