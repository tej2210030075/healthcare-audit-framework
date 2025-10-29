const express = require('express');
const router = express.Router();
const Patient = require('../models/Patient');
const AuditEntry = require('../models/AuditEntry');
const { body, validationResult, query } = require('express-validator');
const winston = require('winston');
const crypto = require('crypto');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'logs/ehr.log' })
  ]
});

// Helper function to log EHR access
const logEHRAccess = async (req, patientId, action, section = 'General') => {
  try {
    const auditData = {
      userId: req.user.id,
      patientId,
      action,
      resource: `EHR-${section}`,
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent') || 'Unknown',
      sessionId: req.sessionID || 'no-session',
      ehrSystem: 'Internal-EHR-v1.0',
      department: req.user.department,
      accessDuration: 0
    };

    const dataString = `${auditData.userId}:${patientId}:${action}:${Date.now()}`;
    auditData.dataHash = crypto.createHash('sha256').update(dataString).digest('hex');

    const auditEntry = new AuditEntry(auditData);
    await auditEntry.save();

    // Log access in patient record
    const patient = await Patient.findOne({ patientId });
    if (patient) {
      await patient.logAccess({
        userId: req.user.id,
        action,
        section,
        ipAddress: auditData.ipAddress,
        auditId: auditEntry._id
      });
    }

    return auditEntry._id;
  } catch (error) {
    logger.error('Failed to log EHR access:', error);
  }
};

// GET /api/ehr/patients/search - Search patients
router.get('/patients/search', [
  query('q').notEmpty().withMessage('Search query is required'),
  query('limit').optional().isInt({ min: 1, max: 50 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { q, limit = 20, page = 1 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const patients = await Patient.searchPatients(q, {
      limit: parseInt(limit),
      skip
    });

    // Log search access
    await logEHRAccess(req, 'SEARCH_QUERY', 'SEARCH', 'PatientSearch');

    res.json({
      success: true,
      data: {
        patients,
        query: q,
        pagination: {
          currentPage: parseInt(page),
          limit: parseInt(limit)
        }
      }
    });

  } catch (error) {
    logger.error('Patient search failed:', error);
    res.status(500).json({
      error: 'Search failed',
      message: error.message
    });
  }
});

// GET /api/ehr/patients/:patientId - Get patient details
router.get('/patients/:patientId', async (req, res) => {
  try {
    const { patientId } = req.params;
    const { section = 'all' } = req.query;

    const patient = await Patient.findOne({ patientId, isActive: true });
    if (!patient) {
      return res.status(404).json({
        error: 'Patient not found',
        message: 'The specified patient does not exist or is inactive'
      });
    }

    // Check access permissions (basic implementation)
    if (patient.privacySettings.restrictedAccess) {
      const isAuthorized = patient.privacySettings.authorizedPersonnel.includes(req.user.id);
      if (!isAuthorized && req.user.role !== 'admin') {
        await logEHRAccess(req, patientId, 'VIEW_DENIED', section);
        return res.status(403).json({
          error: 'Access denied',
          message: 'You are not authorized to access this patient record'
        });
      }
    }

    // Log access
    await logEHRAccess(req, patientId, 'VIEW', section);

    // Filter data based on section requested
    let responseData = patient.toObject();
    
    if (section !== 'all') {
      const allowedSections = ['demographics', 'medical-history', 'medications', 'vitals', 'visits', 'lab-results'];
      if (allowedSections.includes(section)) {
        responseData = {
          patientId: patient.patientId,
          firstName: patient.firstName,
          lastName: patient.lastName,
          [section.replace('-', '')]: patient[section.replace('-', '')]
        };
      }
    }

    res.json({
      success: true,
      data: responseData,
      accessLogged: true
    });

  } catch (error) {
    logger.error('Failed to get patient details:', error);
    res.status(500).json({
      error: 'Failed to retrieve patient',
      message: error.message
    });
  }
});

// POST /api/ehr/patients - Create new patient
router.post('/patients', [
  body('firstName').notEmpty().withMessage('First name is required'),
  body('lastName').notEmpty().withMessage('Last name is required'),
  body('dateOfBirth').isISO8601().withMessage('Valid date of birth is required'),
  body('gender').isIn(['Male', 'Female', 'Other']).withMessage('Valid gender is required'),
  body('ssn').matches(/^\d{3}-\d{2}-\d{4}$/).withMessage('Valid SSN format required (XXX-XX-XXXX)')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    // Generate unique patient ID
    const patientId = `P${Date.now()}${Math.random().toString(36).substr(2, 4).toUpperCase()}`;

    const patientData = {
      ...req.body,
      patientId,
      createdBy: req.user.id,
      lastModifiedBy: req.user.id
    };

    const patient = new Patient(patientData);
    await patient.save();

    // Log creation
    await logEHRAccess(req, patientId, 'CREATE', 'PatientRecord');

    logger.info('New patient created', {
      patientId,
      createdBy: req.user.id,
      department: req.user.department
    });

    res.status(201).json({
      success: true,
      message: 'Patient created successfully',
      data: {
        patientId: patient.patientId,
        fullName: patient.fullName
      }
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        error: 'Duplicate patient',
        message: 'A patient with this SSN or Patient ID already exists'
      });
    }

    logger.error('Failed to create patient:', error);
    res.status(500).json({
      error: 'Failed to create patient',
      message: error.message
    });
  }
});

// PUT /api/ehr/patients/:patientId - Update patient
router.put('/patients/:patientId', async (req, res) => {
  try {
    const { patientId } = req.params;
    const updateData = { ...req.body };
    
    // Remove fields that shouldn't be updated directly
    delete updateData.patientId;
    delete updateData.createdAt;
    delete updateData.createdBy;
    
    updateData.lastModifiedBy = req.user.id;
    updateData.updatedAt = new Date();

    const patient = await Patient.findOneAndUpdate(
      { patientId, isActive: true },
      updateData,
      { new: true, runValidators: true }
    );

    if (!patient) {
      return res.status(404).json({
        error: 'Patient not found'
      });
    }

    // Log update
    await logEHRAccess(req, patientId, 'UPDATE', 'PatientRecord');

    res.json({
      success: true,
      message: 'Patient updated successfully',
      data: patient
    });

  } catch (error) {
    logger.error('Failed to update patient:', error);
    res.status(500).json({
      error: 'Failed to update patient',
      message: error.message
    });
  }
});

module.exports = router;