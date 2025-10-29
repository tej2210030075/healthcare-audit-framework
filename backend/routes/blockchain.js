const express = require('express');
const router = express.Router();
const BlockchainService = require('../../blockchain/blockchain-service');
const AuditEntry = require('../models/AuditEntry');
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'logs/blockchain-routes.log' })
  ]
});

// Initialize blockchain service
const blockchainService = new BlockchainService();

// Initialize blockchain service on first use
let isInitialized = false;
const initializeBlockchain = async () => {
  if (!isInitialized) {
    try {
      await blockchainService.initialize();
      isInitialized = true;
      logger.info('Blockchain service initialized');
    } catch (error) {
      logger.error('Failed to initialize blockchain service:', error);
    }
  }
};

// GET /api/blockchain/status - Get blockchain network status
router.get('/status', async (req, res) => {
  try {
    await initializeBlockchain();
    const status = await blockchainService.getNetworkStatus();
    
    res.json({
      success: true,
      data: status
    });

  } catch (error) {
    logger.error('Failed to get blockchain status:', error);
    res.status(500).json({
      error: 'Failed to get blockchain status',
      message: error.message
    });
  }
});

// GET /api/blockchain/audit/:auditId - Get audit entry from blockchain
router.get('/audit/:auditId', async (req, res) => {
  try {
    await initializeBlockchain();
    const { auditId } = req.params;
    
    // First get the audit entry from database to get blockchain ID
    const auditEntry = await AuditEntry.findById(auditId);
    if (!auditEntry) {
      return res.status(404).json({
        error: 'Audit entry not found',
        message: 'The specified audit entry does not exist'
      });
    }

    if (!auditEntry.blockchainTxHash) {
      return res.status(404).json({
        error: 'Blockchain entry not found',
        message: 'This audit entry has not been recorded on blockchain'
      });
    }

    // Get from blockchain (this would need the blockchain audit ID)
    // For now, return the database entry with blockchain info
    const blockchainData = {
      auditId: auditEntry._id,
      transactionHash: auditEntry.blockchainTxHash,
      blockNumber: auditEntry.blockchainBlockNumber,
      confirmed: auditEntry.blockchainConfirmed,
      timestamp: auditEntry.createdAt,
      data: {
        userId: auditEntry.userId,
        patientId: auditEntry.patientId,
        action: auditEntry.action,
        resource: auditEntry.resource,
        dataHash: auditEntry.dataHash
      }
    };

    res.json({
      success: true,
      data: blockchainData
    });

  } catch (error) {
    logger.error('Failed to get blockchain audit entry:', error);
    res.status(500).json({
      error: 'Failed to get blockchain audit entry',
      message: error.message
    });
  }
});

// POST /api/blockchain/verify/:auditId - Verify audit entry integrity
router.post('/verify/:auditId', async (req, res) => {
  try {
    await initializeBlockchain();
    const { auditId } = req.params;
    
    const auditEntry = await AuditEntry.findById(auditId);
    if (!auditEntry) {
      return res.status(404).json({
        error: 'Audit entry not found'
      });
    }

    const expectedData = {
      userId: auditEntry.userId,
      patientId: auditEntry.patientId,
      action: auditEntry.action,
      resource: auditEntry.resource,
      dataHash: auditEntry.dataHash
    };

    const verificationResult = await blockchainService.verifyAuditIntegrity(
      auditId, 
      expectedData
    );

    res.json({
      success: true,
      data: verificationResult
    });

  } catch (error) {
    logger.error('Failed to verify audit integrity:', error);
    res.status(500).json({
      error: 'Failed to verify audit integrity',
      message: error.message
    });
  }
});

// GET /api/blockchain/metrics - Get blockchain metrics
router.get('/metrics', async (req, res) => {
  try {
    await initializeBlockchain();
    
    const [networkStatus, totalAudits] = await Promise.all([
      blockchainService.getNetworkStatus(),
      blockchainService.getTotalAudits().catch(() => 0)
    ]);

    // Get database metrics
    const dbMetrics = await AuditEntry.aggregate([
      {
        $group: {
          _id: null,
          totalEntries: { $sum: 1 },
          blockchainEntries: {
            $sum: { $cond: ['$blockchainTxHash', 1, 0] }
          },
          confirmedEntries: {
            $sum: { $cond: ['$blockchainConfirmed', 1, 0] }
          }
        }
      }
    ]);

    const metrics = {
      network: networkStatus,
      blockchain: {
        totalAuditsOnChain: totalAudits,
        totalAuditsInDb: dbMetrics[0]?.totalEntries || 0,
        blockchainSyncRate: dbMetrics[0] ? 
          (dbMetrics[0].blockchainEntries / dbMetrics[0].totalEntries * 100).toFixed(2) : 0,
        confirmationRate: dbMetrics[0] ? 
          (dbMetrics[0].confirmedEntries / dbMetrics[0].blockchainEntries * 100).toFixed(2) : 0
      },
      timestamp: new Date().toISOString()
    };

    res.json({
      success: true,
      data: metrics
    });

  } catch (error) {
    logger.error('Failed to get blockchain metrics:', error);
    res.status(500).json({
      error: 'Failed to get blockchain metrics',
      message: error.message
    });
  }
});

// GET /api/blockchain/transactions - Get blockchain transaction history
router.get('/transactions', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const transactions = await AuditEntry.find({
      blockchainTxHash: { $exists: true, $ne: null }
    })
    .select('userId patientId action blockchainTxHash blockchainBlockNumber blockchainConfirmed createdAt')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit));

    const totalCount = await AuditEntry.countDocuments({
      blockchainTxHash: { $exists: true, $ne: null }
    });

    res.json({
      success: true,
      data: {
        transactions,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalCount / parseInt(limit)),
          totalTransactions: totalCount,
          transactionsPerPage: parseInt(limit)
        }
      }
    });

  } catch (error) {
    logger.error('Failed to get transaction history:', error);
    res.status(500).json({
      error: 'Failed to get transaction history',
      message: error.message
    });
  }
});

// POST /api/blockchain/sync - Manually sync pending entries to blockchain
router.post('/sync', async (req, res) => {
  try {
    await initializeBlockchain();
    
    // Get entries that haven't been synced to blockchain
    const pendingEntries = await AuditEntry.find({
      blockchainTxHash: { $exists: false }
    }).limit(50); // Limit to avoid overwhelming the network

    if (pendingEntries.length === 0) {
      return res.json({
        success: true,
        message: 'No pending entries to sync',
        synced: 0
      });
    }

    logger.info(`Starting blockchain sync for ${pendingEntries.length} entries`);

    const results = await blockchainService.batchLogAuditEntries(pendingEntries);
    
    // Update database with blockchain transaction hashes
    let syncedCount = 0;
    for (let i = 0; i < results.length; i++) {
      const result = results[i];
      if (result.success) {
        await AuditEntry.findByIdAndUpdate(pendingEntries[i]._id, {
          blockchainTxHash: result.transactionHash,
          blockchainBlockNumber: result.blockNumber,
          blockchainConfirmed: true
        });
        syncedCount++;
      }
    }

    logger.info(`Blockchain sync completed: ${syncedCount}/${pendingEntries.length} entries synced`);

    res.json({
      success: true,
      message: 'Blockchain sync completed',
      synced: syncedCount,
      total: pendingEntries.length,
      results
    });

  } catch (error) {
    logger.error('Blockchain sync failed:', error);
    res.status(500).json({
      error: 'Blockchain sync failed',
      message: error.message
    });
  }
});

// GET /api/blockchain/health - Blockchain service health check
router.get('/health', async (req, res) => {
  try {
    const health = {
      initialized: isInitialized,
      timestamp: new Date().toISOString()
    };

    if (isInitialized) {
      const networkStatus = await blockchainService.getNetworkStatus();
      health.network = networkStatus;
    }

    res.json({
      success: true,
      data: health
    });

  } catch (error) {
    logger.error('Blockchain health check failed:', error);
    res.status(500).json({
      error: 'Blockchain health check failed',
      message: error.message
    });
  }
});

module.exports = router;