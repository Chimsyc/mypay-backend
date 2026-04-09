const jwt = require('jsonwebtoken')
const { prisma } = require('../config/database')
const { errorResponse } = require('../utils/helpers')

const protect = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return errorResponse(res, 'Not authorized. No token provided', 401)
    }

    const token = authHeader.split(' ')[1]

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    // Find user
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: { wallet: true }
    })

    if (!user) {
      return errorResponse(res, 'User not found', 401)
    }

    if (!user.isActive) {
      return errorResponse(res, 'Account is deactivated', 401)
    }

    // Attach user to request
    req.user = user
    next()

  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return errorResponse(res, 'Invalid token', 401)
    }
    if (error.name === 'TokenExpiredError') {
      return errorResponse(res, 'Token expired. Please login again', 401)
    }
    return errorResponse(res, 'Not authorized', 401)
  }
}

module.exports = { protect }