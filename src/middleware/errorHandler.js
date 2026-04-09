const { errorResponse } = require('../utils/helpers')

const errorHandler = (err, req, res, next) => {
  console.error('Global error:', err)

  // Prisma errors
  if (err.code === 'P2002') {
    return errorResponse(res,
      'This record already exists. Please check your details.',
      409
    )
  }

  if (err.code === 'P2025') {
    return errorResponse(res, 'Record not found', 404)
  }

  if (err.code === 'P2003') {
    return errorResponse(res, 'Related record not found', 400)
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return errorResponse(res, 'Invalid token', 401)
  }

  if (err.name === 'TokenExpiredError') {
    return errorResponse(res, 'Token expired. Please login again', 401)
  }

  // Syntax errors in JSON body
  if (err.type === 'entity.parse.failed') {
    return errorResponse(res, 'Invalid JSON in request body', 400)
  }

  // Default server error
  return errorResponse(res,
    process.env.NODE_ENV === 'development'
      ? err.message
      : 'Something went wrong. Please try again.',
    err.status || 500
  )
}

// Handle 404 routes
const notFound = (req, res) => {
  return errorResponse(res,
    `Route ${req.method} ${req.url} not found`,
    404
  )
}

module.exports = { errorHandler, notFound }