const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const dotenv = require('dotenv')
const { connectDatabase } = require('./config/database')
const { apiLimiter } = require('./middleware/rateLimiter')
const { errorHandler, notFound } = require('./middleware/errorHandler')

dotenv.config()

const app = express()
const PORT = process.env.PORT || 5000

// Security middleware
app.use(helmet())
app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Apply rate limiter to all routes
app.use('/api', apiLimiter)

// Routes
app.use('/api/auth', require('./routes/authRoutes'))
app.use('/api/wallet', require('./routes/walletRoutes'))
app.use('/api/services', require('./routes/servicesRoutes'))

// Health check
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'MyPay API is running 🇲🇼',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  })
})

// Error handlers — must be last
app.use(notFound)
app.use(errorHandler)

// Start server
const startServer = async () => {
  await connectDatabase()
  app.listen(PORT, () => {
    console.log(`
  ╔══════════════════════════════════╗
  ║      MyPay API Server 🇲🇼         ║
  ║   Running on port ${PORT}           ║
  ║   ENV: ${process.env.NODE_ENV}         ║
  ╚══════════════════════════════════╝
    `)
  })
}

startServer()

module.exports = app