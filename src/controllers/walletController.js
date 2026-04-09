const { prisma } = require('../config/database')
const {
  generateReference,
  successResponse,
  errorResponse
} = require('../utils/helpers')

// Get wallet balance
const getBalance = async (req, res) => {
  try {
    const wallet = await prisma.wallet.findUnique({
      where: { userId: req.user.id }
    })

    if (!wallet) {
      return errorResponse(res, 'Wallet not found', 404)
    }

    return successResponse(res, 'Balance fetched successfully', {
      balance: wallet.balance,
      currency: wallet.currency,
      walletId: req.user.walletId
    })

  } catch (error) {
    console.error('Get balance error:', error)
    return errorResponse(res, 'Something went wrong', 500)
  }
}

// Send money
const sendMoney = async (req, res) => {
  try {
    const { phone, amount, description } = req.body
    const senderId = req.user.id

    // Validate fields
    if (!phone || !amount) {
      return errorResponse(res, 'Phone number and amount are required')
    }

    // Validate amount
    if (amount <= 0) {
      return errorResponse(res, 'Amount must be greater than 0')
    }

    if (amount < 100) {
      return errorResponse(res, 'Minimum send amount is MWK 100')
    }

    if (amount > 500000) {
      return errorResponse(res, 'Maximum send amount is MWK 500,000')
    }

    // Cannot send to yourself
    if (phone === req.user.phone) {
      return errorResponse(res, 'You cannot send money to yourself')
    }

    // Find receiver
    const receiver = await prisma.user.findUnique({
      where: { phone },
      include: { wallet: true }
    })

    if (!receiver) {
      return errorResponse(res, 'Recipient not found. Check the phone number')
    }

    if (!receiver.isActive) {
      return errorResponse(res, 'Recipient account is not active')
    }

    // Get sender wallet
    const senderWallet = await prisma.wallet.findUnique({
      where: { userId: senderId }
    })

    // Check balance
    if (senderWallet.balance < amount) {
      return errorResponse(res, 
        `Insufficient balance. Your balance is MWK ${senderWallet.balance.toLocaleString()}`
      )
    }

    // Generate reference
    const reference = generateReference()

    // Do everything in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Deduct from sender
      const updatedSenderWallet = await tx.wallet.update({
        where: { userId: senderId },
        data: { balance: { decrement: amount } }
      })

      // Add to receiver
      await tx.wallet.update({
        where: { userId: receiver.id },
        data: { balance: { increment: amount } }
      })

      // Create transaction record for sender
      const transaction = await tx.transaction.create({
        data: {
          reference,
          type: 'SEND',
          status: 'SUCCESS',
          amount,
          fee: 0,
          currency: 'MWK',
          description: description || `Transfer to ${receiver.fullName}`,
          senderId,
          receiverId: receiver.id,
          metadata: {
            receiverPhone: receiver.phone,
            receiverName: receiver.fullName,
            receiverWalletId: receiver.walletId
          }
        }
      })

      return { transaction, updatedSenderWallet }
    })

    return successResponse(res, 'Money sent successfully', {
      reference: result.transaction.reference,
      amount,
      currency: 'MWK',
      recipient: {
        name: receiver.fullName,
        phone: receiver.phone,
        walletId: receiver.walletId
      },
      newBalance: result.updatedSenderWallet.balance,
      timestamp: result.transaction.createdAt
    })

  } catch (error) {
    console.error('Send money error:', error)
    return errorResponse(res, 'Transaction failed. Please try again', 500)
  }
}

// Top up wallet
const topUp = async (req, res) => {
  try {
    const { amount, source } = req.body

    if (!amount || !source) {
      return errorResponse(res, 'Amount and source are required')
    }

    if (amount <= 0) {
      return errorResponse(res, 'Amount must be greater than 0')
    }

    if (amount > 2000000) {
      return errorResponse(res, 'Maximum top up amount is MWK 2,000,000')
    }

    const reference = generateReference()

    const result = await prisma.$transaction(async (tx) => {
      const updatedWallet = await tx.wallet.update({
        where: { userId: req.user.id },
        data: { balance: { increment: amount } }
      })

      const transaction = await tx.transaction.create({
        data: {
          reference,
          type: 'TOPUP',
          status: 'SUCCESS',
          amount,
          fee: 0,
          currency: 'MWK',
          description: `Top up from ${source}`,
          receiverId: req.user.id,
          metadata: { source }
        }
      })

      return { transaction, updatedWallet }
    })

    return successResponse(res, 'Wallet topped up successfully', {
      reference: result.transaction.reference,
      amount,
      source,
      newBalance: result.updatedWallet.balance,
      currency: 'MWK',
      timestamp: result.transaction.createdAt
    })

  } catch (error) {
    console.error('Top up error:', error)
    return errorResponse(res, 'Top up failed. Please try again', 500)
  }
}

// Withdraw money
const withdraw = async (req, res) => {
  try {
    const { amount, destination } = req.body
    const FEE = 150

    if (!amount || !destination) {
      return errorResponse(res, 'Amount and destination are required')
    }

    if (amount <= 0) {
      return errorResponse(res, 'Amount must be greater than 0')
    }

    const totalDeduction = amount + FEE

    const wallet = await prisma.wallet.findUnique({
      where: { userId: req.user.id }
    })

    if (wallet.balance < totalDeduction) {
      return errorResponse(res,
        `Insufficient balance. You need MWK ${totalDeduction.toLocaleString()} (including MWK ${FEE} fee)`
      )
    }

    const reference = generateReference()

    const result = await prisma.$transaction(async (tx) => {
      const updatedWallet = await tx.wallet.update({
        where: { userId: req.user.id },
        data: { balance: { decrement: totalDeduction } }
      })

      const transaction = await tx.transaction.create({
        data: {
          reference,
          type: 'WITHDRAW',
          status: 'SUCCESS',
          amount,
          fee: FEE,
          currency: 'MWK',
          description: `Withdrawal to ${destination}`,
          senderId: req.user.id,
          metadata: { destination }
        }
      })

      return { transaction, updatedWallet }
    })

    return successResponse(res, 'Withdrawal successful', {
      reference: result.transaction.reference,
      amount,
      fee: FEE,
      totalDeducted: totalDeduction,
      destination,
      newBalance: result.updatedWallet.balance,
      currency: 'MWK',
      timestamp: result.transaction.createdAt
    })

  } catch (error) {
    console.error('Withdraw error:', error)
    return errorResponse(res, 'Withdrawal failed. Please try again', 500)
  }
}

// Get transaction history
const getTransactions = async (req, res) => {
  try {
    const { page = 1, limit = 10, type } = req.query
    const skip = (page - 1) * limit

    const where = {
      OR: [
        { senderId: req.user.id },
        { receiverId: req.user.id }
      ]
    }

    if (type) {
      where.type = type.toUpperCase()
    }

    const transactions = await prisma.transaction.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: parseInt(skip),
      take: parseInt(limit),
      include: {
        sender: {
          select: { fullName: true, phone: true, walletId: true }
        },
        receiver: {
          select: { fullName: true, phone: true, walletId: true }
        }
      }
    })

    const total = await prisma.transaction.count({ where })

    return successResponse(res, 'Transactions fetched successfully', {
      transactions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    })

  } catch (error) {
    console.error('Get transactions error:', error)
    return errorResponse(res, 'Something went wrong', 500)
  }
}

module.exports = {
  getBalance,
  sendMoney,
  topUp,
  withdraw,
  getTransactions
}