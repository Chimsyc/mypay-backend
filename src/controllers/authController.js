const bcrypt = require('bcryptjs')
const { prisma } = require('../config/database')
const {
  generateToken,
  generateWalletId,
  successResponse,
  errorResponse
} = require('../utils/helpers')

// Register new user
const register = async (req, res) => {
  try {
    const { fullName, phone, pin, email } = req.body

    // Check required fields
    if (!fullName || !phone || !pin) {
      return errorResponse(res, 'Full name, phone and PIN are required')
    }

    // Validate phone number format
    if (!/^(\+265|0)[89]\d{8}$/.test(phone)) {
      return errorResponse(res, 'Please enter a valid Malawian phone number')
    }

    // Validate PIN length
    if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
      return errorResponse(res, 'PIN must be exactly 4 digits')
    }

    // Check if phone already exists
    const existingUser = await prisma.user.findUnique({
      where: { phone }
    })

    if (existingUser) {
      return errorResponse(res, 'Phone number already registered')
    }

    // Hash PIN
    const rounds = parseInt(process.env.BCRYPT_ROUNDS) || 12
    const pinHash = await bcrypt.hash(pin, rounds)

    // Generate wallet ID
    const walletId = generateWalletId()

    // Create user and wallet together
    const user = await prisma.user.create({
      data: {
        fullName,
        phone,
        email: email || null,
        pinHash,
        walletId,
        wallet: {
          create: {
            balance: 0,
            currency: 'MWK'
          }
        }
      },
      include: {
        wallet: true
      }
    })

    // Generate token
    const token = generateToken(user.id)

    return successResponse(res, 'Account created successfully', {
      token,
      user: {
        id: user.id,
        fullName: user.fullName,
        phone: user.phone,
        email: user.email,
        walletId: user.walletId,
        isVerified: user.isVerified,
        wallet: {
          balance: user.wallet.balance,
          currency: user.wallet.currency
        }
      }
    }, 201)

  } catch (error) {
    console.error('Register error:', error)
    return errorResponse(res, 'Something went wrong. Please try again', 500)
  }
}

// Login user
const login = async (req, res) => {
  try {
    const { phone, pin } = req.body

    // Check required fields
    if (!phone || !pin) {
      return errorResponse(res, 'Phone and PIN are required')
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { phone },
      include: { wallet: true }
    })

    if (!user) {
      return errorResponse(res, 'Invalid phone number or PIN', 401)
    }

    if (!user.isActive) {
      return errorResponse(res, 'Account is deactivated. Contact support', 401)
    }

    // Check PIN
    const pinMatch = await bcrypt.compare(pin, user.pinHash)

    if (!pinMatch) {
      return errorResponse(res, 'Invalid phone number or PIN', 401)
    }

    // Generate token
    const token = generateToken(user.id)

    return successResponse(res, 'Login successful', {
      token,
      user: {
        id: user.id,
        fullName: user.fullName,
        phone: user.phone,
        email: user.email,
        walletId: user.walletId,
        isVerified: user.isVerified,
        wallet: {
          balance: user.wallet.balance,
          currency: user.wallet.currency
        }
      }
    })

  } catch (error) {
    console.error('Login error:', error)
    return errorResponse(res, 'Something went wrong. Please try again', 500)
  }
}

// Get current user profile
const getProfile = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: { wallet: true }
    })

    return successResponse(res, 'Profile fetched successfully', {
      user: {
        id: user.id,
        fullName: user.fullName,
        phone: user.phone,
        email: user.email,
        walletId: user.walletId,
        isVerified: user.isVerified,
        wallet: {
          balance: user.wallet.balance,
          currency: user.wallet.currency
        },
        createdAt: user.createdAt
      }
    })

  } catch (error) {
    console.error('Get profile error:', error)
    return errorResponse(res, 'Something went wrong', 500)
  }
}

module.exports = { register, login, getProfile }