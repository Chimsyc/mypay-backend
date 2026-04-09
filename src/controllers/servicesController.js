const { prisma } = require('../config/database')
const {
  generateReference,
  successResponse,
  errorResponse
} = require('../utils/helpers')

// Malawian networks
const NETWORKS = {
  airtel: 'Airtel Malawi',
  tnm: 'TNM Mpamba'
}

// Malawian billers
const BILLERS = {
  escom: { name: 'ESCOM Electricity', minAmount: 1000, maxAmount: 500000 },
  waterboard: { name: 'Malawi Water Boards', minAmount: 500, maxAmount: 100000 },
  dstv: { name: 'DStv Subscription', minAmount: 5000, maxAmount: 50000 },
  starimes: { name: 'StarTimes', minAmount: 2000, maxAmount: 20000 },
  mzuni: { name: 'Mzuzu University', minAmount: 10000, maxAmount: 500000 },
  unima: { name: 'University of Malawi', minAmount: 10000, maxAmount: 500000 },
  mra: { name: 'MRA Tax Payment', minAmount: 1000, maxAmount: 10000000 },
  insurance: { name: 'Nico General Insurance', minAmount: 5000, maxAmount: 500000 }
}

// Malawian banks
const BANKS = {
  nbm: { name: 'National Bank of Malawi', fee: 200 },
  standard: { name: 'Standard Bank Malawi', fee: 200 },
  fnb: { name: 'FNB Malawi', fee: 200 },
  nbs: { name: 'NBS Bank', fee: 200 },
  ecobank: { name: 'Ecobank Malawi', fee: 200 },
  cdh: { name: 'CDH Investment Bank', fee: 300 },
  fdh: { name: 'FDH Bank', fee: 200 },
  mybucks: { name: 'MyBucks Banking', fee: 150 }
}

// ── BUY AIRTIME ──────────────────────────────────────────
const buyAirtime = async (req, res) => {
  try {
    const { phone, amount, network } = req.body

    // Validate fields
    if (!phone || !amount || !network) {
      return errorResponse(res, 'Phone, amount and network are required')
    }

    // Validate network
    if (!NETWORKS[network.toLowerCase()]) {
      return errorResponse(res, 'Invalid network. Use airtel or tnm')
    }

    // Validate phone
    if (!/^(\+265|0)[89]\d{8}$/.test(phone)) {
      return errorResponse(res, 'Please enter a valid Malawian phone number')
    }

    // Validate amount
    if (amount < 100) {
      return errorResponse(res, 'Minimum airtime amount is MWK 100')
    }

    if (amount > 50000) {
      return errorResponse(res, 'Maximum airtime amount is MWK 50,000')
    }

    // Check balance
    const wallet = await prisma.wallet.findUnique({
      where: { userId: req.user.id }
    })

    if (wallet.balance < amount) {
      return errorResponse(res,
        `Insufficient balance. Your balance is MWK ${wallet.balance.toLocaleString()}`
      )
    }

    const reference = generateReference()
    const networkName = NETWORKS[network.toLowerCase()]

    // Deduct and record
    const result = await prisma.$transaction(async (tx) => {
      const updatedWallet = await tx.wallet.update({
        where: { userId: req.user.id },
        data: { balance: { decrement: amount } }
      })

      const transaction = await tx.transaction.create({
        data: {
          reference,
          type: 'AIRTIME',
          status: 'SUCCESS',
          amount,
          fee: 0,
          currency: 'MWK',
          description: `${networkName} airtime for ${phone}`,
          senderId: req.user.id,
          metadata: {
            phone,
            network: networkName,
            type: 'airtime'
          }
        }
      })

      return { transaction, updatedWallet }
    })

    return successResponse(res, 'Airtime purchased successfully', {
      reference: result.transaction.reference,
      phone,
      network: networkName,
      amount,
      currency: 'MWK',
      newBalance: result.updatedWallet.balance,
      timestamp: result.transaction.createdAt
    })

  } catch (error) {
    console.error('Buy airtime error:', error)
    return errorResponse(res, 'Airtime purchase failed. Please try again', 500)
  }
}

// ── PAY BILL ─────────────────────────────────────────────
const payBill = async (req, res) => {
  try {
    const { billerCode, accountNumber, amount } = req.body

    // Validate fields
    if (!billerCode || !accountNumber || !amount) {
      return errorResponse(res, 'Biller code, account number and amount are required')
    }

    // Validate biller
    const biller = BILLERS[billerCode.toLowerCase()]
    if (!biller) {
      return errorResponse(res,
        `Invalid biller. Valid billers are: ${Object.keys(BILLERS).join(', ')}`
      )
    }

    // Validate amount for biller
    if (amount < biller.minAmount) {
      return errorResponse(res,
        `Minimum amount for ${biller.name} is MWK ${biller.minAmount.toLocaleString()}`
      )
    }

    if (amount > biller.maxAmount) {
      return errorResponse(res,
        `Maximum amount for ${biller.name} is MWK ${biller.maxAmount.toLocaleString()}`
      )
    }

    // Check balance
    const wallet = await prisma.wallet.findUnique({
      where: { userId: req.user.id }
    })

    if (wallet.balance < amount) {
      return errorResponse(res,
        `Insufficient balance. Your balance is MWK ${wallet.balance.toLocaleString()}`
      )
    }

    const reference = generateReference()

    // Deduct and record
    const result = await prisma.$transaction(async (tx) => {
      const updatedWallet = await tx.wallet.update({
        where: { userId: req.user.id },
        data: { balance: { decrement: amount } }
      })

      const transaction = await tx.transaction.create({
        data: {
          reference,
          type: 'BILL',
          status: 'SUCCESS',
          amount,
          fee: 0,
          currency: 'MWK',
          description: `${biller.name} payment for account ${accountNumber}`,
          senderId: req.user.id,
          metadata: {
            billerCode,
            billerName: biller.name,
            accountNumber
          }
        }
      })

      return { transaction, updatedWallet }
    })

    return successResponse(res, `${biller.name} payment successful`, {
      reference: result.transaction.reference,
      biller: biller.name,
      accountNumber,
      amount,
      currency: 'MWK',
      newBalance: result.updatedWallet.balance,
      timestamp: result.transaction.createdAt
    })

  } catch (error) {
    console.error('Pay bill error:', error)
    return errorResponse(res, 'Bill payment failed. Please try again', 500)
  }
}

// ── BANK TRANSFER ─────────────────────────────────────────
const bankTransfer = async (req, res) => {
  try {
    const { bankCode, accountNumber, accountName, amount } = req.body

    // Validate fields
    if (!bankCode || !accountNumber || !accountName || !amount) {
      return errorResponse(res,
        'Bank code, account number, account name and amount are required'
      )
    }

    // Validate bank
    const bank = BANKS[bankCode.toLowerCase()]
    if (!bank) {
      return errorResponse(res,
        `Invalid bank. Valid banks are: ${Object.keys(BANKS).join(', ')}`
      )
    }

    // Validate amount
    if (amount < 500) {
      return errorResponse(res, 'Minimum bank transfer amount is MWK 500')
    }

    if (amount > 5000000) {
      return errorResponse(res, 'Maximum bank transfer amount is MWK 5,000,000')
    }

    const totalDeduction = amount + bank.fee

    // Check balance
    const wallet = await prisma.wallet.findUnique({
      where: { userId: req.user.id }
    })

    if (wallet.balance < totalDeduction) {
      return errorResponse(res,
        `Insufficient balance. You need MWK ${totalDeduction.toLocaleString()} (including MWK ${bank.fee} fee)`
      )
    }

    const reference = generateReference()

    // Deduct and record
    const result = await prisma.$transaction(async (tx) => {
      const updatedWallet = await tx.wallet.update({
        where: { userId: req.user.id },
        data: { balance: { decrement: totalDeduction } }
      })

      const transaction = await tx.transaction.create({
        data: {
          reference,
          type: 'BANK_TRANSFER',
          status: 'PENDING',
          amount,
          fee: bank.fee,
          currency: 'MWK',
          description: `Bank transfer to ${accountName} at ${bank.name}`,
          senderId: req.user.id,
          metadata: {
            bankCode,
            bankName: bank.name,
            accountNumber,
            accountName
          }
        }
      })

      return { transaction, updatedWallet }
    })

    return successResponse(res, 'Bank transfer initiated successfully', {
      reference: result.transaction.reference,
      bank: bank.name,
      accountNumber,
      accountName,
      amount,
      fee: bank.fee,
      totalDeducted: totalDeduction,
      status: 'PENDING',
      note: 'Transfer will be processed within 24 hours on business days',
      newBalance: result.updatedWallet.balance,
      currency: 'MWK',
      timestamp: result.transaction.createdAt
    })

  } catch (error) {
    console.error('Bank transfer error:', error)
    return errorResponse(res, 'Bank transfer failed. Please try again', 500)
  }
}

// ── GET BILLERS LIST ──────────────────────────────────────
const getBillers = async (req, res) => {
  try {
    const billersList = Object.entries(BILLERS).map(([code, details]) => ({
      code,
      name: details.name,
      minAmount: details.minAmount,
      maxAmount: details.maxAmount
    }))

    return successResponse(res, 'Billers fetched successfully', {
      billers: billersList
    })
  } catch (error) {
    return errorResponse(res, 'Something went wrong', 500)
  }
}

// ── GET BANKS LIST ────────────────────────────────────────
const getBanks = async (req, res) => {
  try {
    const banksList = Object.entries(BANKS).map(([code, details]) => ({
      code,
      name: details.name,
      transferFee: details.fee
    }))

    return successResponse(res, 'Banks fetched successfully', {
      banks: banksList
    })
  } catch (error) {
    return errorResponse(res, 'Something went wrong', 500)
  }
}

module.exports = {
  buyAirtime,
  payBill,
  bankTransfer,
  getBillers,
  getBanks
}