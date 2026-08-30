const express = require('express')
const router  = express.Router()
const multer  = require('multer')
const { authMiddleware } = require('../middleware/authMiddleware')
const { uploadCSV } = require('../controllers/uploadController')

// Store file in memory (no disk storage) — cleaned up after processing
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,  // 10 MB max
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const allowed = ['text/csv', 'application/csv', 'application/vnd.ms-excel', 'text/plain']
    const ext     = (file.originalname || '').toLowerCase()

    if (allowed.includes(file.mimetype) || ext.endsWith('.csv')) {
      cb(null, true)
    } else {
      cb(new Error('Only CSV files are allowed.'), false)
    }
  },
})

// ── POST /api/upload ──────────────────────────────────────────
router.post(
  '/',
  authMiddleware,
  upload.single('file'),   // field name must be "file"
  uploadCSV
)

module.exports = router
