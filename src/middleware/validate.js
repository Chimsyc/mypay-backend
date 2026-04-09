const { validationResult, body } = require('express-validator')
const { errorResponse } = require('../utils/helpers')

// Run validation and return errors if any
const validate = (req, res, next) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(err => err.msg)
    return errorResponse(res, errorMessages[0], 400, errors.array())
  }
  next()
}

// Register validation rules
const registerRules = [
  body('fullName')
    .trim()
    .notEmpty().withMessage('Full name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Full name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z\s]+$/).withMessage('Full name can only contain letters and spaces'),

  body('phone')
    .trim()
    .notEmpty().withMessage('Phone number is required')
    .matches(/^(\+265|0)[89]\d{8}$/).withMessage('Please enter a valid Malawian phone number e.g. +265999123456'),

  body('pin')
    .notEmpty().withMessage('PIN is required')
    .isLength({ min: 4, max: 4 }).withMessage('PIN must be exactly 4 digits')
    .isNumeric().withMessage('PIN must contain only numbers'),

  body('email')
    .optional()
    .isEmail().withMessage('Please enter a valid email address')
    .normalizeEmail()
]

// Login validation rules
const loginRules = [
  body('phone')
    .trim()
    .notEmpty().withMessage('Phone number is required')
    .matches(/^(\+265|0)[89]\d{8}$/).withMessage('Please enter a valid Malawian phone number'),

  body('pin')
    .notEmpty().withMessage('PIN is required')
    .isLength({ min: 4, max: 4 }).withMessage('PIN must be exactly 4 digits')
    .isNumeric().withMessage('PIN must contain only numbers')
]

// Send money validation rules
const sendMoneyRules = [
  body('phone')
    .trim()
    .notEmpty().withMessage('Recipient phone number is required')
    .matches(/^(\+265|0)[89]\d{8}$/).withMessage('Please enter a valid Malawian phone number'),

  body('amount')
    .notEmpty().withMessage('Amount is required')
    .isNumeric().withMessage('Amount must be a number')
    .custom(value => {
      if (value < 100) throw new Error('Minimum send amount is MWK 100')
      if (value > 500000) throw new Error('Maximum send amount is MWK 500,000')
      return true
    }),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage('Description cannot exceed 200 characters')
]

// Top up validation rules
const topUpRules = [
  body('amount')
    .notEmpty().withMessage('Amount is required')
    .isNumeric().withMessage('Amount must be a number')
    .custom(value => {
      if (value <= 0) throw new Error('Amount must be greater than 0')
      if (value > 2000000) throw new Error('Maximum top up is MWK 2,000,000')
      return true
    }),

  body('source')
    .trim()
    .notEmpty().withMessage('Source is required')
    .isLength({ max: 100 }).withMessage('Source cannot exceed 100 characters')
]

// Withdraw validation rules
const withdrawRules = [
  body('amount')
    .notEmpty().withMessage('Amount is required')
    .isNumeric().withMessage('Amount must be a number')
    .custom(value => {
      if (value <= 0) throw new Error('Amount must be greater than 0')
      if (value > 1000000) throw new Error('Maximum withdrawal is MWK 1,000,000')
      return true
    }),

  body('destination')
    .trim()
    .notEmpty().withMessage('Destination is required')
    .isLength({ max: 100 }).withMessage('Destination cannot exceed 100 characters')
]

// Airtime validation rules
const airtimeRules = [
  body('phone')
    .trim()
    .notEmpty().withMessage('Phone number is required')
    .matches(/^(\+265|0)[89]\d{8}$/).withMessage('Please enter a valid Malawian phone number'),

  body('amount')
    .notEmpty().withMessage('Amount is required')
    .isNumeric().withMessage('Amount must be a number')
    .custom(value => {
      if (value < 100) throw new Error('Minimum airtime amount is MWK 100')
      if (value > 50000) throw new Error('Maximum airtime amount is MWK 50,000')
      return true
    }),

  body('network')
    .trim()
    .notEmpty().withMessage('Network is required')
    .isIn(['airtel', 'tnm']).withMessage('Network must be airtel or tnm')
]

// Bill payment validation rules
const billRules = [
  body('billerCode')
    .trim()
    .notEmpty().withMessage('Biller code is required')
    .isIn(['escom', 'waterboard', 'dstv', 'starimes', 'mzuni', 'unima', 'mra', 'insurance'])
    .withMessage('Invalid biller code'),

  body('accountNumber')
    .trim()
    .notEmpty().withMessage('Account number is required')
    .isLength({ min: 4, max: 50 }).withMessage('Account number must be between 4 and 50 characters'),

  body('amount')
    .notEmpty().withMessage('Amount is required')
    .isNumeric().withMessage('Amount must be a number')
    .custom(value => {
      if (value <= 0) throw new Error('Amount must be greater than 0')
      return true
    })
]

// Bank transfer validation rules
const bankTransferRules = [
  body('bankCode')
    .trim()
    .notEmpty().withMessage('Bank code is required')
    .isIn(['nbm', 'standard', 'fnb', 'nbs', 'ecobank', 'cdh', 'fdh', 'mybucks'])
    .withMessage('Invalid bank code'),

  body('accountNumber')
    .trim()
    .notEmpty().withMessage('Account number is required')
    .isLength({ min: 6, max: 20 }).withMessage('Account number must be between 6 and 20 characters'),

  body('accountName')
    .trim()
    .notEmpty().withMessage('Account name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Account name must be between 2 and 100 characters'),

  body('amount')
    .notEmpty().withMessage('Amount is required')
    .isNumeric().withMessage('Amount must be a number')
    .custom(value => {
      if (value < 500) throw new Error('Minimum bank transfer is MWK 500')
      if (value > 5000000) throw new Error('Maximum bank transfer is MWK 5,000,000')
      return true
    })
]

module.exports = {
  validate,
  registerRules,
  loginRules,
  sendMoneyRules,
  topUpRules,
  withdrawRules,
  airtimeRules,
  billRules,
  bankTransferRules
}