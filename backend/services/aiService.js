const axios = require('axios');
const winston = require('winston');
const AuditEntry = require('../models/AuditEntry');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'logs/ai-service.log' })
  ]
});

class AIService {
  constructor() {
    this.aiEngineUrl = process.env.AI_ENGINE_URL || 'http://localhost:8000';
    this.isEnabled = process.env.AI_ANALYSIS_ENABLED !== 'false';
  }

  /**
   * Analyze audit entry for anomalies using AI engine
   */
  async analyzeAuditEntry(auditEntry) {
    if (!this.isEnabled) {
      logger.info('AI analysis disabled, skipping analysis');
      return null;
    }

    try {
      // Prepare data for AI analysis
      const analysisData = this.prepareAnalysisData(auditEntry);
      
      // Call AI engine
      const response = await axios.post(`${this.aiEngineUrl}/analyze`, analysisData, {
        timeout: 30000,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.AI_ENGINE_API_KEY}`
        }
      });

      const aiResult = response.data;
      
      // Update audit entry with AI analysis results
      await this.updateAuditEntryWithAIResults(auditEntry._id, aiResult);
      
      logger.info('AI analysis completed', {
        auditId: auditEntry._id,
        isAnomalous: aiResult.is_anomaly,
        riskLevel: aiResult.risk_level
      });

      return aiResult;

    } catch (error) {
      logger.error('AI analysis failed', {
        auditId: auditEntry._id,
        error: error.message
      });
      
      // Don't throw error - audit logging should continue even if AI fails
      return null;
    }
  }

  /**
   * Prepare audit entry data for AI analysis
   */
  prepareAnalysisData(auditEntry) {
    return {
      user_id: auditEntry.userId,
      patient_id: auditEntry.patientId,
      action: auditEntry.action,
      resource: auditEntry.resource,
      timestamp: auditEntry.createdAt.toISOString(),
      ip_address: auditEntry.ipAddress,
      user_agent: auditEntry.userAgent,
      session_id: auditEntry.sessionId,
      ehr_system: auditEntry.ehrSystem,
      department: auditEntry.department,
      access_duration: auditEntry.accessDuration,
      hour_of_day: auditEntry.createdAt.getHours(),
      day_of_week: auditEntry.createdAt.getDay(),
      is_weekend: auditEntry.createdAt.getDay() === 0 || auditEntry.createdAt.getDay() === 6,
      is_night_shift: auditEntry.createdAt.getHours() >= 22 || auditEntry.createdAt.getHours() <= 6
    };
  }

  /**
   * Update audit entry with AI analysis results
   */
  async updateAuditEntryWithAIResults(auditId, aiResult) {
    try {
      const updateData = {
        'aiAnalysis.isAnomalous': aiResult.is_anomaly || false,
        'aiAnalysis.anomalyScore': aiResult.anomaly_score || 0,
        'aiAnalysis.riskLevel': aiResult.risk_level || 'LOW',
        'aiAnalysis.confidence': aiResult.confidence || 'MEDIUM',
        'aiAnalysis.explanation': aiResult.explanation || ''
      };

      // Add key factors if available
      if (aiResult.key_factors && Array.isArray(aiResult.key_factors)) {
        updateData['aiAnalysis.keyFactors'] = aiResult.key_factors.map(factor => ({
          factor: factor.factor || '',
          impact: factor.impact || '',
          description: factor.description || ''
        }));
      }

      await AuditEntry.findByIdAndUpdate(auditId, updateData);
      
      // If high risk, flag for immediate review
      if (aiResult.risk_level === 'HIGH' || aiResult.risk_level === 'CRITICAL') {
        await AuditEntry.findByIdAndUpdate(auditId, {
          flagged: true,
          flagReason: `High risk anomaly detected: ${aiResult.explanation}`
        });
        
        // TODO: Send alert notification
        await this.sendHighRiskAlert(auditId, aiResult);
      }

    } catch (error) {
      logger.error('Failed to update audit entry with AI results', {
        auditId,
        error: error.message
      });
    }
  }

  /**
   * Send alert for high-risk anomalies
   */
  async sendHighRiskAlert(auditId, aiResult) {
    try {
      // TODO: Implement alert mechanism (email, Slack, etc.)
      logger.warn('HIGH RISK ANOMALY DETECTED', {
        auditId,
        riskLevel: aiResult.risk_level,
        explanation: aiResult.explanation
      });

      // Mark alert as sent
      await AuditEntry.findByIdAndUpdate(auditId, {
        alertSent: true,
        alertSentAt: new Date()
      });

    } catch (error) {
      logger.error('Failed to send high risk alert', {
        auditId,
        error: error.message
      });
    }
  }

  /**
   * Batch analyze multiple audit entries
   */
  async batchAnalyze(auditEntries) {
    if (!this.isEnabled || !auditEntries.length) {
      return [];
    }

    try {
      const analysisData = auditEntries.map(entry => this.prepareAnalysisData(entry));
      
      const response = await axios.post(`${this.aiEngineUrl}/batch-analyze`, {
        entries: analysisData
      }, {
        timeout: 60000,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.AI_ENGINE_API_KEY}`
        }
      });

      const results = response.data.results || [];
      
      // Update audit entries with results
      for (let i = 0; i < results.length && i < auditEntries.length; i++) {
        await this.updateAuditEntryWithAIResults(auditEntries[i]._id, results[i]);
      }

      logger.info('Batch AI analysis completed', {
        entriesAnalyzed: results.length,
        anomaliesDetected: results.filter(r => r.is_anomaly).length
      });

      return results;

    } catch (error) {
      logger.error('Batch AI analysis failed', {
        entriesCount: auditEntries.length,
        error: error.message
      });
      return [];
    }
  }

  /**
   * Get AI model performance metrics
   */
  async getModelMetrics() {
    if (!this.isEnabled) {
      return null;
    }

    try {
      const response = await axios.get(`${this.aiEngineUrl}/metrics`, {
        timeout: 10000,
        headers: {
          'Authorization': `Bearer ${process.env.AI_ENGINE_API_KEY}`
        }
      });

      return response.data;

    } catch (error) {
      logger.error('Failed to fetch AI model metrics', {
        error: error.message
      });
      return null;
    }
  }

  /**
   * Retrain AI model with recent data
   */
  async retrainModel(timeRangeHours = 168) { // Default: 1 week
    if (!this.isEnabled) {
      return null;
    }

    try {
      const startDate = new Date(Date.now() - timeRangeHours * 60 * 60 * 1000);
      
      // Get recent audit entries for training
      const trainingData = await AuditEntry.find({
        createdAt: { $gte: startDate }
      }).lean();

      if (trainingData.length < 100) {
        logger.warn('Insufficient data for model retraining', {
          dataPoints: trainingData.length
        });
        return null;
      }

      // Prepare training data
      const formattedData = trainingData.map(entry => this.prepareAnalysisData(entry));

      const response = await axios.post(`${this.aiEngineUrl}/retrain`, {
        training_data: formattedData
      }, {
        timeout: 300000, // 5 minutes
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.AI_ENGINE_API_KEY}`
        }
      });

      logger.info('AI model retrained successfully', {
        trainingDataPoints: trainingData.length,
        modelMetrics: response.data
      });

      return response.data;

    } catch (error) {
      logger.error('AI model retraining failed', {
        error: error.message
      });
      return null;
    }
  }

  /**
   * Get explainable AI insights for a specific audit entry
   */
  async getExplanation(auditId) {
    if (!this.isEnabled) {
      return null;
    }

    try {
      const auditEntry = await AuditEntry.findById(auditId);
      if (!auditEntry) {
        throw new Error('Audit entry not found');
      }

      const analysisData = this.prepareAnalysisData(auditEntry);
      
      const response = await axios.post(`${this.aiEngineUrl}/explain`, analysisData, {
        timeout: 30000,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.AI_ENGINE_API_KEY}`
        }
      });

      return response.data;

    } catch (error) {
      logger.error('Failed to get AI explanation', {
        auditId,
        error: error.message
      });
      return null;
    }
  }
}

module.exports = new AIService();