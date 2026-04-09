const jwt = require('jsonwebtoken')
const { v4: uuidv4 } = require('uuid')

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN }
  )
}

// Generate wallet ID
const generateWalletId = () => {
  const prefix = 'MW'
  const random = Math.floor(10000 + Math.random() * 90000)
  return `${prefix}-${random}`
}

// Generate transaction reference
const generateReference = () => {
  const timestamp = Date.now()
  const random = Math.floor(1000 + Math.random() * 9000)
  return `TXN${timestamp}${random}`
}

// Format currency
const formatMWK = (amount) => {
  return new Intl.NumberFormat('en-MW', {
    style: 'currency',
    currency: 'MWK'
  }).format(amount)
}

// Success response
const successResponse = (res, message, data = {}, statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    timestamp: new Date().toISOString()
  })
}

// Error response
const errorResponse = (res, message, statusCode = 400, errors = null) => {
  return res.status(statusCode).json({
    success: false,
    message,
    errors,
    timestamp: new Date().toISOString()
  })
}

module.exports = {
  generateToken,
  generateWalletId,
  generateReference,
  formatMWK,
  successResponse,
  errorResponse
}