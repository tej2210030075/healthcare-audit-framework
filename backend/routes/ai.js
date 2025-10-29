const express = require('express');
const router = express.Router();
const aiService = require('../services/aiService');
const AuditEntry = require('../models/AuditEntry');
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'logs/ai-routes.log' })
  ]
});

// GET /api/ai/metrics - Get AI model metrics
router.get('/metrics', async (req, res) => {
  try {
    const metrics = await aiService.getModelMetrics();
    
    if (!metrics) {
      return res.status(503).json({
        error: 'AI service unavailable',
        message: 'AI analysis is currently disabled or unavailable'
      });
    }

    res.json({
      success: true,
      data: metrics
    });

  } catch (error) {
    logger.error('Failed to get AI metrics:', error);
    res.status(500).json({
      error: 'Failed to get AI metrics',
      message: error.message
    });
  }
});

// POST /api/ai/retrain - Retrain AI model
router.post('/retrain', async (req, res) => {
  try {
    const { timeRangeHours = 168 } = req.body; // Default: 1 week
    
    logger.info('AI model retraining initiated', {
      userId: req.user.id,
      timeRangeHours
    });

    const result = await aiService.retrainModel(timeRangeHours);
    
    if (!result) {
      return res.status(400).json({
        error: 'Retraining failed',
        message: 'Insufficient data or AI service unavailable'
      });
    }

    res.json({
      success: true,
      message: 'Model retraining completed successfully',
      data: result
    });

  } catch (error) {
    logger.error('AI model retraining failed:', error);
    res.status(500).json({
      error: 'Retraining failed',
      message: error.message
    });
  }
});

// GET /api/ai/explain/:auditId - Get AI explanation for specific audit entry
router.get('/explain/:auditId', async (req, res) => {
  try {
    const { auditId } = req.params;
    
    const explanation = await aiService.getExplanation(auditId);
    
    if (!explanation) {
      return res.status(404).json({
        error: 'Explanation not available',
        message: 'AI explanation could not be generated for this audit entry'
      });
    }

    res.json({
      success: true,
      data: explanation
    });

  } catch (error) {
    logger.error('Failed to get AI explanation:', error);
    res.status(500).json({
      error: 'Failed to get explanation',
      message: error.message
    });
  }
});

// POST /api/ai/analyze - Analyze single audit entry
router.post('/analyze', async (req, res) => {
  try {
    const auditData = req.body;
    
    // Create temporary audit entry for analysis
    const tempEntry = new AuditEntry(auditData);
    
    const result = await aiService.analyzeAuditEntry(tempEntry);
    
    if (!result) {
      return res.status(503).json({
        error: 'Analysis unavailable',
        message: 'AI analysis service is currently unavailable'
      });
    }

    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    logger.error('AI analysis failed:', error);
    res.status(500).json({
      error: 'Analysis failed',
      message: error.message
    });
  }
});

// POST /api/ai/batch-analyze - Batch analyze multiple audit entries
router.post('/batch-analyze', async (req, res) => {
  try {
    const { auditIds } = req.body;
    
    if (!auditIds || !Array.isArray(auditIds)) {
      return res.status(400).json({
        error: 'Invalid request',
        message: 'auditIds array is required'
      });
    }

    // Get audit entries
    const auditEntries = await AuditEntry.find({
      _id: { $in: auditIds }
    });

    if (auditEntries.length === 0) {
      return res.status(404).json({
        error: 'No audit entries found',
        message: 'None of the specified audit entries were found'
      });
    }

    const results = await aiService.batchAnalyze(auditEntries);

    res.json({
      success: true,
      data: {
        results,
        processed: auditEntries.length,
        requested: auditIds.length
      }
    });

  } catch (error) {
    logger.error('Batch AI analysis failed:', error);
    res.status(500).json({
      error: 'Batch analysis failed',
      message: error.message
    });
  }
});

// GET /api/ai/global-explanations - Get global model explanations
router.get('/global-explanations', async (req, res) => {
  try {
    // This would call the AI engine for global explanations
    // For now, return mock data
    const globalExplanations = {
      timestamp: new Date().toISOString(),
      most_important_features: [
        { feature: 'hour_of_day', importance: 0.25 },
        { feature: 'is_weekend', importance: 0.18 },
        { feature: 'access_frequency', importance: 0.15 },
        { feature: 'unique_patients', importance: 0.12 },
        { feature: 'department', importance: 0.10 }
      ],
      model_behavior: 'The model primarily focuses on temporal patterns and user behavior anomalies when detecting suspicious access.',
      feature_interactions: [
        'Weekend access combined with night shift hours increases anomaly score',
        'High access frequency with unusual patient diversity triggers alerts'
      ]
    };

    res.json({
      success: true,
      data: globalExplanations
    });

  } catch (error) {
    logger.error('Failed to get global explanations:', error);
    res.status(500).json({
      error: 'Failed to get global explanations',
      message: error.message
    });
  }
});

// GET /api/ai/anomaly-trends - Get anomaly detection trends
router.get('/anomaly-trends', async (req, res) => {
  try {
    const { hours = 24 } = req.query;
    
    const startDate = new Date(Date.now() - hours * 60 * 60 * 1000);
    
    const trends = await AuditEntry.aggregate([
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
        $sort: { '_id.hour': 1 }
      }
    ]);

    res.json({
      success: true,
      data: {
        trends,
        timeRange: `${hours} hours`,
        generatedAt: new Date().toISOString()
      }
    });

  } catch (error) {
    logger.error('Failed to get anomaly trends:', error);
    res.status(500).json({
      error: 'Failed to get anomaly trends',
      message: error.message
    });
  }
});

// GET /api/ai/model-status - Get AI model status
router.get('/model-status', async (req, res) => {
  try {
    const status = {
      enabled: process.env.AI_ANALYSIS_ENABLED !== 'false',
      engineUrl: process.env.AI_ENGINE_URL || 'http://localhost:8000',
      lastRetrained: null, // Would come from database
      modelVersion: '1.0.0',
      performance: {
        accuracy: 0.94,
        precision: 0.89,
        recall: 0.92,
        f1Score: 0.90
      },
      healthCheck: 'healthy' // Would come from actual health check
    };

    res.json({
      success: true,
      data: status
    });

  } catch (error) {
    logger.error('Failed to get model status:', error);
    res.status(500).json({
      error: 'Failed to get model status',
      message: error.message
    });
  }
});

module.exports = router;