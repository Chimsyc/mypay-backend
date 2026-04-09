const express = require('express')
const router = express.Router()
const {
  buyAirtime,
  payBill,
  bankTransfer,
  getBillers,
  getBanks
} = require('../controllers/servicesController')
const { protect } = require('../middleware/auth')
const { transactionLimiter } = require('../middleware/rateLimiter')
const {
  validate,
  airtimeRules,
  billRules,
  bankTransferRules
} = require('../middleware/validate')

// Public routes
router.get('/billers', getBillers)
router.get('/banks', getBanks)

// Protected routes
router.use(protect)
router.post('/airtime', transactionLimiter, airtimeRules, validate, buyAirtime)
router.post('/bills', transactionLimiter, billRules, validate, payBill)
router.post('/bank-transfer', transactionLimiter, bankTransferRules, validate, bankTransfer)

module.exports = router