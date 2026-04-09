const express = require('express')
const router = express.Router()
const {
  getBalance,
  sendMoney,
  topUp,
  withdraw,
  getTransactions
} = require('../controllers/walletController')
const { protect } = require('../middleware/auth')
const { transactionLimiter } = require('../middleware/rateLimiter')
const {
  validate,
  sendMoneyRules,
  topUpRules,
  withdrawRules
} = require('../middleware/validate')

// All routes protected
router.use(protect)

router.get('/balance', getBalance)
router.post('/send', transactionLimiter, sendMoneyRules, validate, sendMoney)
router.post('/topup', transactionLimiter, topUpRules, validate, topUp)
router.post('/withdraw', transactionLimiter, withdrawRules, validate, withdraw)
router.get('/transactions', getTransactions)

module.exports = router