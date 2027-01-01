const bcrypt = require('bcryptjs')
const { query } = require('../config/db')

const User = {
  // Find by email — include passwordHash for login verification
  async findByEmail(email) {
    if (!email) return null
    const { rows } = await query(
      `SELECT
         id,
         name,
         email,
         password_hash AS "passwordHash",
         role,
         created_at AS "createdAt",
         updated_at AS "updatedAt"
       FROM users
       WHERE LOWER(email) = LOWER(TRIM($1))
       LIMIT 1`,
      [String(email)]
    )
    return rows[0] || null
  },

  // Find by PostgreSQL integer id — used by authMiddleware
  async findById(id) {
    const numericId = Number(id)
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return null
    }

    const { rows } = await query(
      `SELECT
         id,
         name,
         email,
         role,
         created_at AS "createdAt",
         updated_at AS "updatedAt"
       FROM users
       WHERE id = $1
       LIMIT 1`,
      [numericId]
    )
    return rows[0] || null
  },

  // Create a new user, hash password, return safe object (no hash)
  async create({ name, email, password, role = 'analyst' }) {
    const SALT_ROUNDS = 12
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS)

    const { rows } = await query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, LOWER(TRIM($2)), $3, $4)
       RETURNING id, name, email, role, created_at AS "createdAt"`,
      [name.trim(), String(email), passwordHash, role]
    )
    return rows[0]
  },

  // Compare plain text password against stored hash
  async verifyPassword(plainPassword, hash) {
    return bcrypt.compare(plainPassword, hash)
  },
}

module.exports = User
