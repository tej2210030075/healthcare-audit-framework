const express = require('express');
const router = express.Router();
const AuditEntry = require('../models/AuditEntry');
const { body, validationResult, query } = require('express-validator');
const crypto = require('crypto');
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'logs/audit.log' })
  ]
});

// Validation middleware
const validateAuditEntry = [
  body('userId').notEmpty().withMessage('User ID is required'),
  body('patientId').notEmpty().withMessage('Patient ID is required'),
  body('action').isIn(['VIEW', 'CREATE', 'UPDATE', 'DELETE', 'EXPORT', 'PRINT', 'SEARCH'])
    .withMessage('Invalid action'),
  body('resource').notEmpty().withMessage('Resource is required'),
  body('ipAddress').isIP().withMessage('Valid IP address is required'),
  body('userAgent').notEmpty().withMessage('User agent is required'),
  body('sessionId').notEmpty().withMessage('Session ID is required'),
  body('ehrSystem').notEmpty().withMessage('EHR system is required'),
  body('department').notEmpty().withMessage('Department is required')
];

// POST /api/audit/log - Log new audit entry
router.post('/log', validateAuditEntry, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const {
      userId,
      patientId,
      action,
      resource,
      ipAddress,
      userAgent,
      sessionId,
      ehrSystem,
      department,
      accessDuration
    } = req.body;

    // Generate data hash for integrity
    const dataString = `${userId}:${patientId}:${action}:${resource}:${Date.now()}`;
    const dataHash = crypto.createHash('sha256').update(dataString).digest('hex');

    // Create audit entry
    const auditEntry = new AuditEntry({
      userId,
      patientId,
      action,
      resource,
      ipAddress,
      userAgent,
      sessionId,
      dataHash,
      ehrSystem,
      department,
      accessDuration: accessDuration || 0
    });

    await auditEntry.save();

    // Log the audit entry creation
    logger.info('Audit entry created', {
      auditId: auditEntry._id,
      userId,
      patientId,
      action,
      resource
    });

    // TODO: Trigger AI analysis asynchronously
    // TODO: Submit to blockchain asynchronously

    res.status(201).json({
      success: true,
      auditId: auditEntry._id,
      message: 'Audit entry logged successfully'
    });

  } catch (error) {
    logger.error('Error creating audit entry:', error);
    res.status(500).json({
      error: 'Failed to log audit entry',
      message: error.message
    });
  }
});

// GET /api/audit/entries - Get audit entries with filtering and pagination
router.get('/entries', [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('userId').optional().notEmpty().withMessage('User ID cannot be empty'),
  query('patientId').optional().notEmpty().withMessage('Patient ID cannot be empty'),
  query('action').optional().isIn(['VIEW', 'CREATE', 'UPDATE', 'DELETE', 'EXPORT', 'PRINT', 'SEARCH']),
  query('anomalous').optional().isBoolean().withMessage('Anomalous must be boolean'),
  query('riskLevel').optional().isIn(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  query('startDate').optional().isISO8601().withMessage('Start date must be valid ISO date'),
  query('endDate').optional().isISO8601().withMessage('End date must be valid ISO date')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const {
      page = 1,
      limit = 20,
      userId,
      patientId,
      action,
      anomalous,
      riskLevel,
      startDate,
      endDate,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Build filter query
    const filter = {};
    
    if (userId) filter.userId = userId;
    if (patientId) filter.patientId = patientId;
    if (action) filter.action = action;
    if (anomalous !== undefined) filter['aiAnalysis.isAnomalous'] = anomalous === 'true';
    if (riskLevel) filter['aiAnalysis.riskLevel'] = riskLevel;
    
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    // Execute query with pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const [entries, totalCount] = await Promise.all([
      AuditEntry.find(filter)
        .sort(sortOptions)
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      AuditEntry.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        entries,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalCount / parseInt(limit)),
          totalEntries: totalCount,
          entriesPerPage: parseInt(limit)
        }
      }
    });

  } catch (error) {
    logger.error('Error fetching audit entries:', error);
    res.status(500).json({
      error: 'Failed to fetch audit entries',
      message: error.message
    });
  }
});

// GET /api/audit/entries/:id - Get specific audit entry
router.get('/entries/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const entry = await AuditEntry.findById(id);
    if (!entry) {
      return res.status(404).json({
        error: 'Audit entry not found'
      });
    }

    res.json({
      success: true,
      data: entry
    });

  } catch (error) {
    logger.error('Error fetching audit entry:', error);
    res.status(500).json({
      error: 'Failed to fetch audit entry',
      message: error.message
    });
  }
});

// PUT /api/audit/entries/:id/review - Mark entry as reviewed
router.put('/entries/:id/review', [
  body('reviewNotes').optional().isString().withMessage('Review notes must be string')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { id } = req.params;
    const { reviewNotes } = req.body;
    const reviewerId = req.user.id; // From auth middleware

    const entry = await AuditEntry.findByIdAndUpdate(
      id,
      {
        reviewed: true,
        reviewedBy: reviewerId,
        reviewedAt: new Date(),
        reviewNotes: reviewNotes || ''
      },
      { new: true }
    );

    if (!entry) {
      return res.status(404).json({
        error: 'Audit entry not found'
      });
    }

    logger.info('Audit entry reviewed', {
      auditId: id,
      reviewerId,
      reviewNotes
    });

    res.json({
      success: true,
      message: 'Audit entry marked as reviewed',
      data: entry
    });

  } catch (error) {
    logger.error('Error reviewing audit entry:', error);
    res.status(500).json({
      error: 'Failed to review audit entry',
      message: error.message
    });
  }
});

// GET /api/audit/stats - Get audit statistics
router.get('/stats', [
  query('timeRange').optional().isInt({ min: 1, max: 168 }).withMessage('Time range must be between 1 and 168 hours')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { timeRange = 24 } = req.query;
    
    const stats = await AuditEntry.getAnomalyStats(parseInt(timeRange));
    
    // Calculate additional metrics
    const anomalyRate = stats.totalEntries > 0 
      ? (stats.anomalousEntries / stats.totalEntries * 100).toFixed(2)
      : 0;

    res.json({
      success: true,
      data: {
        ...stats,
        anomalyRate: parseFloat(anomalyRate),
        timeRangeHours: parseInt(timeRange)
      }
    });

  } catch (error) {
    logger.error('Error fetching audit stats:', error);
    res.status(500).json({
      error: 'Failed to fetch audit statistics',
      message: error.message
    });
  }
});

// GET /api/audit/user/:userId/pattern - Get user access patterns
router.get('/user/:userId/pattern', [
  query('days').optional().isInt({ min: 1, max: 90 }).withMessage('Days must be between 1 and 90')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { userId } = req.params;
    const { days = 30 } = req.query;
    
    const startDate = new Date(Date.now() - parseInt(days) * 24 * 60 * 60 * 1000);
    
    const patterns = await AuditEntry.aggregate([
      {
        $match: {
          userId,
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: {
            hour: { $hour: '$createdAt' },
            dayOfWeek: { $dayOfWeek: '$createdAt' }
          },
          count: { $sum: 1 },
          anomalousCount: {
            $sum: { $cond: ['$aiAnalysis.isAnomalous', 1, 0] }
          }
        }
      },
      {
        $sort: { '_id.dayOfWeek': 1, '_id.hour': 1 }
      }
    ]);

    res.json({
      success: true,
      data: {
        userId,
        timeRange: `${days} days`,
        patterns
      }
    });

  } catch (error) {
    logger.error('Error fetching user patterns:', error);
    res.status(500).json({
      error: 'Failed to fetch user patterns',
      message: error.message
    });
  }
});

// GET /api/audit/entries - Get audit entries with pagination and filtering
router.get('/entries', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      userId,
      patientId,
      action,
      riskLevel,
      startDate,
      endDate,
      search
    } = req.query;

    // Build filter object
    const filter = {};
    
    if (userId) filter.userId = userId;
    if (patientId) filter.patientId = patientId;
    if (action) filter.action = action;
    if (riskLevel) filter['aiAnalysis.riskLevel'] = riskLevel;
    
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    // Search functionality
    if (search) {
      filter.$or = [
        { patientId: { $regex: search, $options: 'i' } },
        { action: { $regex: search, $options: 'i' } },
        { resource: { $regex: search, $options: 'i' } },
        { department: { $regex: search, $options: 'i' } }
      ];
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get entries with pagination
    const entries = await AuditEntry.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    // Get total count for pagination
    const total = await AuditEntry.countDocuments(filter);

    // Calculate stats
    const stats = await AuditEntry.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          anomalies: {
            $sum: { $cond: ['$aiAnalysis.isAnomalous', 1, 0] }
          },
          highRisk: {
            $sum: { 
              $cond: [
                { $eq: ['$aiAnalysis.riskLevel', 'HIGH'] }, 
                1, 
                0
              ] 
            }
          }
        }
      }
    ]);

    const statsResult = stats[0] || { total: 0, anomalies: 0, highRisk: 0 };

    res.json({
      success: true,
      data: {
        entries,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / parseInt(limit)),
          totalEntries: total,
          limit: parseInt(limit)
        },
        stats: statsResult
      }
    });

  } catch (error) {
    logger.error('Error fetching audit entries:', error);
    res.status(500).json({
      error: 'Failed to fetch audit entries',
      message: error.message
    });
  }
});

// GET /api/audit/entries/:id - Get specific audit entry
router.get('/entries/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const entry = await AuditEntry.findById(id);
    
    if (!entry) {
      return res.status(404).json({
        error: 'Audit entry not found'
      });
    }

    res.json({
      success: true,
      data: entry
    });

  } catch (error) {
    logger.error('Error fetching audit entry:', error);
    res.status(500).json({
      error: 'Failed to fetch audit entry',
      message: error.message
    });
  }
});

// GET /api/audit/stats - Get audit statistics
router.get('/stats', async (req, res) => {
  try {
    const { timeRange = 24 } = req.query; // hours
    
    const startDate = new Date(Date.now() - timeRange * 60 * 60 * 1000);
    
    const stats = await AuditEntry.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: null,
          totalEntries: { $sum: 1 },
          anomalies: {
            $sum: { $cond: ['$aiAnalysis.isAnomalous', 1, 0] }
          },
          highRisk: {
            $sum: { 
              $cond: [
                { $eq: ['$aiAnalysis.riskLevel', 'HIGH'] }, 
                1, 
                0
              ] 
            }
          },
          mediumRisk: {
            $sum: { 
              $cond: [
                { $eq: ['$aiAnalysis.riskLevel', 'MEDIUM'] }, 
                1, 
                0
              ] 
            }
          },
          lowRisk: {
            $sum: { 
              $cond: [
                { $eq: ['$aiAnalysis.riskLevel', 'LOW'] }, 
                1, 
                0
              ] 
            }
          }
        }
      }
    ]);

    const result = stats[0] || {
      totalEntries: 0,
      anomalies: 0,
      highRisk: 0,
      mediumRisk: 0,
      lowRisk: 0
    };

    res.json({
      success: true,
      data: {
        ...result,
        timeRange: `${timeRange} hours`,
        generatedAt: new Date().toISOString()
      }
    });

  } catch (error) {
    logger.error('Error fetching audit stats:', error);
    res.status(500).json({
      error: 'Failed to fetch audit statistics',
      message: error.message
    });
  }
});

module.exports = router;