const express = require('express');
const router = express.Router();
const AuditEntry = require('../models/AuditEntry');
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'logs/dashboard-routes.log' })
  ]
});

// GET /api/dashboard/overview - Get dashboard overview data
router.get('/overview', async (req, res) => {
  try {
    const { timeRange = 24 } = req.query; // hours
    const startDate = new Date(Date.now() - timeRange * 60 * 60 * 1000);

    // Get basic statistics
    const stats = await AuditEntry.getAnomalyStats(timeRange);

    // Get department breakdown
    const departmentStats = await AuditEntry.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$department',
          totalAccesses: { $sum: 1 },
          anomalies: {
            $sum: { $cond: ['$aiAnalysis.isAnomalous', 1, 0] }
          },
          highRisk: {
            $sum: { 
              $cond: [
                { $in: ['$aiAnalysis.riskLevel', ['HIGH', 'CRITICAL']] }, 
                1, 
                0
              ] 
            }
          }
        }
      },
      {
        $sort: { totalAccesses: -1 }
      }
    ]);

    // Get hourly trends
    const hourlyTrends = await AuditEntry.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: {
            hour: { $hour: '$createdAt' }
          },
          totalAccesses: { $sum: 1 },
          anomalies: {
            $sum: { $cond: ['$aiAnalysis.isAnomalous', 1, 0] }
          }
        }
      },
      {
        $sort: { '_id.hour': 1 }
      }
    ]);

    // Get top users by access count
    const topUsers = await AuditEntry.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$userId',
          totalAccesses: { $sum: 1 },
          anomalies: {
            $sum: { $cond: ['$aiAnalysis.isAnomalous', 1, 0] }
          },
          uniquePatients: { $addToSet: '$patientId' }
        }
      },
      {
        $project: {
          userId: '$_id',
          totalAccesses: 1,
          anomalies: 1,
          uniquePatients: { $size: '$uniquePatients' }
        }
      },
      {
        $sort: { totalAccesses: -1 }
      },
      {
        $limit: 10
      }
    ]);

    const overview = {
      stats,
      departmentStats,
      hourlyTrends,
      topUsers,
      timeRange: `${timeRange} hours`,
      generatedAt: new Date().toISOString()
    };

    res.json({
      success: true,
      data: overview
    });

  } catch (error) {
    logger.error('Failed to get dashboard overview:', error);
    res.status(500).json({
      error: 'Failed to get dashboard overview',
      message: error.message
    });
  }
});

// GET /api/dashboard/realtime - Get real-time metrics
router.get('/realtime', async (req, res) => {
  try {
    const now = new Date();
    const lastHour = new Date(now.getTime() - 60 * 60 * 1000);
    const last5Minutes = new Date(now.getTime() - 5 * 60 * 1000);

    // Get recent activity
    const recentActivity = await AuditEntry.find({
      createdAt: { $gte: last5Minutes }
    })
    .select('userId patientId action aiAnalysis.isAnomalous aiAnalysis.riskLevel createdAt')
    .sort({ createdAt: -1 })
    .limit(10);

    // Get current hour stats
    const currentHourStats = await AuditEntry.aggregate([
      {
        $match: {
          createdAt: { $gte: lastHour }
        }
      },
      {
        $group: {
          _id: null,
          totalAccesses: { $sum: 1 },
          anomalies: {
            $sum: { $cond: ['$aiAnalysis.isAnomalous', 1, 0] }
          },
          criticalEvents: {
            $sum: { $cond: [{ $eq: ['$aiAnalysis.riskLevel', 'CRITICAL'] }, 1, 0] }
          }
        }
      }
    ]);

    // Get active users (last 5 minutes)
    const activeUsers = await AuditEntry.distinct('userId', {
      createdAt: { $gte: last5Minutes }
    });

    const realTimeData = {
      recentActivity,
      currentHourStats: currentHourStats[0] || {
        totalAccesses: 0,
        anomalies: 0,
        criticalEvents: 0
      },
      activeUsers: activeUsers.length,
      timestamp: now.toISOString()
    };

    res.json({
      success: true,
      data: realTimeData
    });

  } catch (error) {
    logger.error('Failed to get real-time metrics:', error);
    res.status(500).json({
      error: 'Failed to get real-time metrics',
      message: error.message
    });
  }
});

// GET /api/dashboard/compliance - Get compliance report
router.get('/compliance', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({
        error: 'Missing parameters',
        message: 'startDate and endDate are required'
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    // Get compliance metrics
    const complianceData = await AuditEntry.aggregate([
      {
        $match: {
          createdAt: { $gte: start, $lte: end }
        }
      },
      {
        $group: {
          _id: null,
          totalAccesses: { $sum: 1 },
          reviewedAccesses: {
            $sum: { $cond: ['$reviewed', 1, 0] }
          },
          flaggedAccesses: {
            $sum: { $cond: ['$flagged', 1, 0] }
          },
          blockchainRecorded: {
            $sum: { $cond: ['$blockchainTxHash', 1, 0] }
          },
          anomalousAccesses: {
            $sum: { $cond: ['$aiAnalysis.isAnomalous', 1, 0] }
          }
        }
      }
    ]);

    // Get department compliance
    const departmentCompliance = await AuditEntry.aggregate([
      {
        $match: {
          createdAt: { $gte: start, $lte: end }
        }
      },
      {
        $group: {
          _id: '$department',
          totalAccesses: { $sum: 1 },
          reviewedAccesses: {
            $sum: { $cond: ['$reviewed', 1, 0] }
          },
          anomalousAccesses: {
            $sum: { $cond: ['$aiAnalysis.isAnomalous', 1, 0] }
          }
        }
      },
      {
        $project: {
          department: '$_id',
          totalAccesses: 1,
          reviewedAccesses: 1,
          anomalousAccesses: 1,
          reviewRate: {
            $multiply: [
              { $divide: ['$reviewedAccesses', '$totalAccesses'] },
              100
            ]
          },
          anomalyRate: {
            $multiply: [
              { $divide: ['$anomalousAccesses', '$totalAccesses'] },
              100
            ]
          }
        }
      }
    ]);

    const compliance = complianceData[0] || {
      totalAccesses: 0,
      reviewedAccesses: 0,
      flaggedAccesses: 0,
      blockchainRecorded: 0,
      anomalousAccesses: 0
    };

    // Calculate compliance rates
    const complianceRates = {
      reviewRate: compliance.totalAccesses > 0 ? 
        (compliance.reviewedAccesses / compliance.totalAccesses * 100).toFixed(2) : 0,
      blockchainRate: compliance.totalAccesses > 0 ? 
        (compliance.blockchainRecorded / compliance.totalAccesses * 100).toFixed(2) : 0,
      anomalyRate: compliance.totalAccesses > 0 ? 
        (compliance.anomalousAccesses / compliance.totalAccesses * 100).toFixed(2) : 0
    };

    const report = {
      period: {
        startDate: start.toISOString(),
        endDate: end.toISOString()
      },
      summary: {
        ...compliance,
        ...complianceRates
      },
      departmentCompliance,
      generatedAt: new Date().toISOString(),
      generatedBy: req.user.username
    };

    res.json({
      success: true,
      data: report
    });

  } catch (error) {
    logger.error('Failed to generate compliance report:', error);
    res.status(500).json({
      error: 'Failed to generate compliance report',
      message: error.message
    });
  }
});

// GET /api/dashboard/export - Export audit data
router.get('/export', async (req, res) => {
  try {
    const {
      startDate,
      endDate,
      format = 'json',
      includeAI = 'true',
      includeBlockchain = 'true'
    } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({
        error: 'Missing parameters',
        message: 'startDate and endDate are required'
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    // Build projection based on options
    let projection = {
      userId: 1,
      patientId: 1,
      action: 1,
      resource: 1,
      ipAddress: 1,
      userAgent: 1,
      ehrSystem: 1,
      department: 1,
      createdAt: 1
    };

    if (includeAI === 'true') {
      projection.aiAnalysis = 1;
    }

    if (includeBlockchain === 'true') {
      projection.blockchainTxHash = 1;
      projection.blockchainBlockNumber = 1;
      projection.blockchainConfirmed = 1;
    }

    const auditData = await AuditEntry.find({
      createdAt: { $gte: start, $lte: end }
    })
    .select(projection)
    .sort({ createdAt: -1 })
    .limit(10000); // Limit to prevent memory issues

    if (format === 'csv') {
      // Convert to CSV format
      const csv = convertToCSV(auditData);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=audit-export.csv');
      res.send(csv);
    } else {
      // Return JSON
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename=audit-export.json');
      res.json({
        exportInfo: {
          startDate: start.toISOString(),
          endDate: end.toISOString(),
          recordCount: auditData.length,
          exportedAt: new Date().toISOString(),
          exportedBy: req.user.username
        },
        data: auditData
      });
    }

    logger.info('Audit data exported', {
      userId: req.user.id,
      recordCount: auditData.length,
      format,
      startDate,
      endDate
    });

  } catch (error) {
    logger.error('Failed to export audit data:', error);
    res.status(500).json({
      error: 'Failed to export audit data',
      message: error.message
    });
  }
});

// Helper function to convert JSON to CSV
function convertToCSV(data) {
  if (data.length === 0) return '';

  const headers = Object.keys(data[0]);
  const csvHeaders = headers.join(',');
  
  const csvRows = data.map(row => {
    return headers.map(header => {
      const value = row[header];
      if (typeof value === 'object' && value !== null) {
        return `"${JSON.stringify(value).replace(/"/g, '""')}"`;
      }
      return `"${String(value).replace(/"/g, '""')}"`;
    }).join(',');
  });

  return [csvHeaders, ...csvRows].join('\n');
}

module.exports = router;