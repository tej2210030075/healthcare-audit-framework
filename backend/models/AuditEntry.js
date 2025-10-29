const mongoose = require('mongoose');

const auditEntrySchema = new mongoose.Schema({
  // Basic audit information
  userId: {
    type: String,
    required: true,
    index: true
  },
  patientId: {
    type: String,
    required: true,
    index: true
  },
  action: {
    type: String,
    required: true,
    enum: ['VIEW', 'CREATE', 'UPDATE', 'DELETE', 'EXPORT', 'PRINT', 'SEARCH']
  },
  resource: {
    type: String,
    required: true
  },
  
  // Technical details
  ipAddress: {
    type: String,
    required: true
  },
  userAgent: {
    type: String,
    required: true
  },
  sessionId: {
    type: String,
    required: true
  },
  
  // Data integrity
  dataHash: {
    type: String,
    required: true
  },
  
  // AI analysis results
  aiAnalysis: {
    isAnomalous: {
      type: Boolean,
      default: false
    },
    anomalyScore: {
      type: Number,
      default: 0
    },
    riskLevel: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      default: 'LOW'
    },
    explanation: {
      type: String,
      default: ''
    },
    confidence: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH'],
      default: 'MEDIUM'
    },
    keyFactors: [{
      factor: String,
      impact: String,
      description: String
    }]
  },
  
  // Blockchain integration
  blockchainTxHash: {
    type: String,
    index: true
  },
  blockchainBlockNumber: {
    type: Number
  },
  blockchainConfirmed: {
    type: Boolean,
    default: false
  },
  
  // Additional metadata
  ehrSystem: {
    type: String,
    required: true
  },
  department: {
    type: String,
    required: true
  },
  accessDuration: {
    type: Number, // in seconds
    default: 0
  },
  
  // Compliance and review
  reviewed: {
    type: Boolean,
    default: false
  },
  reviewedBy: {
    type: String
  },
  reviewedAt: {
    type: Date
  },
  reviewNotes: {
    type: String
  },
  
  // Flags and alerts
  flagged: {
    type: Boolean,
    default: false
  },
  flagReason: {
    type: String
  },
  alertSent: {
    type: Boolean,
    default: false
  },
  alertSentAt: {
    type: Date
  }
}, {
  timestamps: true,
  collection: 'audit_entries'
});

// Indexes for performance
auditEntrySchema.index({ userId: 1, createdAt: -1 });
auditEntrySchema.index({ patientId: 1, createdAt: -1 });
auditEntrySchema.index({ 'aiAnalysis.isAnomalous': 1, createdAt: -1 });
auditEntrySchema.index({ 'aiAnalysis.riskLevel': 1, createdAt: -1 });
auditEntrySchema.index({ blockchainTxHash: 1 });
auditEntrySchema.index({ createdAt: -1 });

// Virtual for formatted timestamp
auditEntrySchema.virtual('formattedTimestamp').get(function() {
  return this.createdAt.toISOString();
});

// Method to check if entry needs review
auditEntrySchema.methods.needsReview = function() {
  return this.aiAnalysis.isAnomalous && !this.reviewed;
};

// Method to calculate risk score
auditEntrySchema.methods.calculateRiskScore = function() {
  let score = Math.abs(this.aiAnalysis.anomalyScore);
  
  // Adjust based on risk level
  const riskMultipliers = {
    'LOW': 1,
    'MEDIUM': 2,
    'HIGH': 3,
    'CRITICAL': 5
  };
  
  return score * (riskMultipliers[this.aiAnalysis.riskLevel] || 1);
};

// Static method to get anomaly statistics
auditEntrySchema.statics.getAnomalyStats = async function(timeRange = 24) {
  const startTime = new Date(Date.now() - timeRange * 60 * 60 * 1000);
  
  const stats = await this.aggregate([
    {
      $match: {
        createdAt: { $gte: startTime }
      }
    },
    {
      $group: {
        _id: null,
        totalEntries: { $sum: 1 },
        anomalousEntries: {
          $sum: { $cond: ['$aiAnalysis.isAnomalous', 1, 0] }
        },
        criticalEntries: {
          $sum: { $cond: [{ $eq: ['$aiAnalysis.riskLevel', 'CRITICAL'] }, 1, 0] }
        },
        highRiskEntries: {
          $sum: { $cond: [{ $eq: ['$aiAnalysis.riskLevel', 'HIGH'] }, 1, 0] }
        },
        averageAnomalyScore: { $avg: '$aiAnalysis.anomalyScore' }
      }
    }
  ]);
  
  return stats[0] || {
    totalEntries: 0,
    anomalousEntries: 0,
    criticalEntries: 0,
    highRiskEntries: 0,
    averageAnomalyScore: 0
  };
};

module.exports = mongoose.model('AuditEntry', auditEntrySchema);