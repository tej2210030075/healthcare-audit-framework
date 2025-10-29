const mongoose = require('mongoose');

const patientSchema = new mongoose.Schema({
  patientId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  firstName: {
    type: String,
    required: true
  },
  lastName: {
    type: String,
    required: true
  },
  dateOfBirth: {
    type: Date,
    required: true
  },
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other'],
    required: true
  },
  ssn: {
    type: String,
    required: true,
    unique: true
  },
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: { type: String, default: 'USA' }
  },
  contactInfo: {
    phone: String,
    email: String,
    emergencyContact: {
      name: String,
      phone: String,
      relationship: String
    }
  },
  insurance: {
    provider: String,
    policyNumber: String,
    groupNumber: String
  },
  medicalHistory: [{
    condition: String,
    diagnosedDate: Date,
    status: { type: String, enum: ['Active', 'Resolved', 'Chronic'] },
    notes: String
  }],
  allergies: [{
    allergen: String,
    severity: { type: String, enum: ['Mild', 'Moderate', 'Severe'] },
    reaction: String
  }],
  medications: [{
    name: String,
    dosage: String,
    frequency: String,
    prescribedBy: String,
    startDate: Date,
    endDate: Date,
    status: { type: String, enum: ['Active', 'Discontinued', 'Completed'] }
  }],
  vitals: [{
    recordedAt: { type: Date, default: Date.now },
    bloodPressure: {
      systolic: Number,
      diastolic: Number
    },
    heartRate: Number,
    temperature: Number,
    weight: Number,
    height: Number,
    bmi: Number,
    recordedBy: String
  }],
  visits: [{
    visitId: String,
    date: Date,
    type: { type: String, enum: ['Routine', 'Emergency', 'Follow-up', 'Consultation'] },
    provider: String,
    department: String,
    chiefComplaint: String,
    diagnosis: String,
    treatment: String,
    notes: String,
    followUpRequired: Boolean,
    followUpDate: Date
  }],
  labResults: [{
    testId: String,
    testName: String,
    orderedBy: String,
    orderedDate: Date,
    collectedDate: Date,
    resultDate: Date,
    results: [{
      parameter: String,
      value: String,
      unit: String,
      referenceRange: String,
      status: { type: String, enum: ['Normal', 'Abnormal', 'Critical'] }
    }],
    interpretation: String
  }],
  accessLog: [{
    accessedBy: String,
    accessedAt: { type: Date, default: Date.now },
    accessType: { type: String, enum: ['VIEW', 'EDIT', 'PRINT', 'EXPORT'] },
    section: String,
    ipAddress: String,
    auditId: { type: mongoose.Schema.Types.ObjectId, ref: 'AuditEntry' }
  }],
  privacySettings: {
    restrictedAccess: { type: Boolean, default: false },
    authorizedPersonnel: [String],
    accessRestrictions: String
  },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  createdBy: String,
  lastModifiedBy: String
});

// Indexes for performance
patientSchema.index({ patientId: 1 });
patientSchema.index({ 'contactInfo.email': 1 });
patientSchema.index({ ssn: 1 });
patientSchema.index({ createdAt: -1 });

// Virtual for full name
patientSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// Virtual for age
patientSchema.virtual('age').get(function() {
  const today = new Date();
  const birthDate = new Date(this.dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
});

// Method to add access log entry
patientSchema.methods.logAccess = function(accessData) {
  this.accessLog.push({
    accessedBy: accessData.userId,
    accessType: accessData.action,
    section: accessData.section || 'General',
    ipAddress: accessData.ipAddress,
    auditId: accessData.auditId
  });
  
  this.updatedAt = new Date();
  return this.save();
};

// Method to get recent access history
patientSchema.methods.getRecentAccess = function(days = 30) {
  const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return this.accessLog.filter(log => log.accessedAt >= cutoffDate);
};

// Static method to search patients
patientSchema.statics.searchPatients = function(query, options = {}) {
  const { limit = 20, skip = 0 } = options;
  
  const searchRegex = new RegExp(query, 'i');
  
  return this.find({
    $or: [
      { patientId: searchRegex },
      { firstName: searchRegex },
      { lastName: searchRegex },
      { 'contactInfo.email': searchRegex }
    ],
    isActive: true
  })
  .select('patientId firstName lastName dateOfBirth contactInfo.phone contactInfo.email')
  .limit(limit)
  .skip(skip)
  .sort({ lastName: 1, firstName: 1 });
};

// Pre-save middleware to update timestamps
patientSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

module.exports = mongoose.model('Patient', patientSchema);