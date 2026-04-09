const express = require('express')
const router = express.Router()
const { register, login, getProfile } = require('../controllers/authController')
const { protect } = require('../middleware/auth')
const { loginLimiter, registerLimiter } = require('../middleware/rateLimiter')
const {
  validate,
  registerRules,
  loginRules
} = require('../middleware/validate')

// Public routes
router.post('/register', registerLimiter, registerRules, validate, register)
router.post('/login', loginLimiter, loginRules, validate, login)

// Protected routes
router.get('/profile', protect, getProfile)

module.exports = router