#!/usr/bin/env node

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');
require('dotenv').config();

console.log('🔧 Setting up Healthcare Audit Framework (Free Version)');
console.log('=====================================================');

// Connect to MongoDB
const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/healthcare-audit-demo';

async function setupDatabase() {
  try {
    console.log('📡 Connecting to MongoDB...');
    await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ Connected to MongoDB');

    // Import models
    const AuditEntry = require('../backend/models/AuditEntry');
    const Patient = require('../backend/models/Patient');

    // Clear existing data
    console.log('🧹 Clearing existing data...');
    await AuditEntry.deleteMany({});
    await Patient.deleteMany({});

    // Create demo patients
    console.log('👥 Creating demo patients...');
    const demoPatients = [
      {
        patientId: 'DEMO001',
        firstName: 'John',
        lastName: 'Doe',
        dateOfBirth: new Date('1985-03-15'),
        gender: 'Male',
        ssn: 'XXX-XX-1234', // Anonymized
        address: {
          street: '123 Demo Street',
          city: 'Demo City',
          state: 'DC',
          zipCode: '12345'
        },
        contactInfo: {
          phone: '555-0123',
          email: 'john.doe@demo.com'
        },
        medicalHistory: {
          allergies: ['Penicillin'],
          conditions: ['Hypertension'],
          surgeries: []
        },
        medications: [
          {
            name: 'Lisinopril',
            dosage: '10mg',
            frequency: 'Daily',
            prescribedDate: new Date('2024-01-15')
          }
        ],
        vitalSigns: [
          {
            date: new Date(),
            bloodPressure: { systolic: 130, diastolic: 85 },
            heartRate: 72,
            temperature: 98.6,
            weight: 180,
            height: 70
          }
        ],
        createdBy: 'demo-system',
        lastModifiedBy: 'demo-system'
      },
      {
        patientId: 'DEMO002',
        firstName: 'Jane',
        lastName: 'Smith',
        dateOfBirth: new Date('1990-07-22'),
        gender: 'Female',
        ssn: 'XXX-XX-5678',
        address: {
          street: '456 Demo Avenue',
          city: 'Demo City',
          state: 'DC',
          zipCode: '12346'
        },
        contactInfo: {
          phone: '555-0456',
          email: 'jane.smith@demo.com'
        },
        medicalHistory: {
          allergies: ['Shellfish'],
          conditions: ['Diabetes Type 2'],
          surgeries: []
        },
        medications: [
          {
            name: 'Metformin',
            dosage: '500mg',
            frequency: 'Twice daily',
            prescribedDate: new Date('2024-02-01')
          }
        ],
        vitalSigns: [
          {
            date: new Date(),
            bloodPressure: { systolic: 120, diastolic: 80 },
            heartRate: 68,
            temperature: 98.4,
            weight: 140,
            height: 65
          }
        ],
        createdBy: 'demo-system',
        lastModifiedBy: 'demo-system'
      },
      {
        patientId: 'DEMO003',
        firstName: 'Robert',
        lastName: 'Johnson',
        dateOfBirth: new Date('1975-11-08'),
        gender: 'Male',
        ssn: 'XXX-XX-9012',
        address: {
          street: '789 Demo Boulevard',
          city: 'Demo City',
          state: 'DC',
          zipCode: '12347'
        },
        contactInfo: {
          phone: '555-0789',
          email: 'robert.johnson@demo.com'
        },
        medicalHistory: {
          allergies: [],
          conditions: ['Asthma'],
          surgeries: ['Appendectomy (2010)']
        },
        medications: [
          {
            name: 'Albuterol Inhaler',
            dosage: '90mcg',
            frequency: 'As needed',
            prescribedDate: new Date('2024-01-20')
          }
        ],
        vitalSigns: [
          {
            date: new Date(),
            bloodPressure: { systolic: 125, diastolic: 82 },
            heartRate: 75,
            temperature: 98.7,
            weight: 175,
            height: 72
          }
        ],
        createdBy: 'demo-system',
        lastModifiedBy: 'demo-system'
      }
    ];

    await Patient.insertMany(demoPatients);
    console.log(`✅ Created ${demoPatients.length} demo patients`);

    // Create demo audit entries
    console.log('📋 Creating demo audit entries...');
    const demoAudits = [
      {
        userId: 'demo-doctor',
        userName: 'Dr. Demo',
        userRole: 'Doctor',
        action: 'VIEW_PATIENT',
        resourceType: 'Patient',
        resourceId: 'DEMO001',
        patientId: 'DEMO001',
        department: 'Cardiology',
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0 (Demo Browser)',
        sessionId: 'demo-session-1',
        timestamp: new Date(),
        details: {
          viewedSections: ['demographics', 'medical_history'],
          accessReason: 'Routine checkup'
        },
        riskLevel: 'LOW',
        aiAnalysis: {
          anomalyScore: 0.1,
          riskFactors: [],
          explanation: 'Normal access pattern for assigned patient'
        }
      },
      {
        userId: 'demo-nurse',
        userName: 'Nurse Demo',
        userRole: 'Nurse',
        action: 'UPDATE_VITALS',
        resourceType: 'Patient',
        resourceId: 'DEMO002',
        patientId: 'DEMO002',
        department: 'Emergency',
        ipAddress: '192.168.1.101',
        userAgent: 'Mozilla/5.0 (Demo Browser)',
        sessionId: 'demo-session-2',
        timestamp: new Date(Date.now() - 3600000), // 1 hour ago
        details: {
          updatedFields: ['blood_pressure', 'heart_rate'],
          previousValues: { bloodPressure: '118/78', heartRate: 70 },
          newValues: { bloodPressure: '120/80', heartRate: 68 }
        },
        riskLevel: 'LOW',
        aiAnalysis: {
          anomalyScore: 0.05,
          riskFactors: [],
          explanation: 'Standard vital signs update during shift'
        }
      },
      {
        userId: 'demo-admin',
        userName: 'Admin Demo',
        userRole: 'Administrator',
        action: 'BULK_EXPORT',
        resourceType: 'Patient',
        resourceId: 'MULTIPLE',
        patientId: null,
        department: 'IT',
        ipAddress: '192.168.1.102',
        userAgent: 'Mozilla/5.0 (Demo Browser)',
        sessionId: 'demo-session-3',
        timestamp: new Date(Date.now() - 7200000), // 2 hours ago
        details: {
          exportType: 'compliance_report',
          recordCount: 150,
          dateRange: '2024-01-01 to 2024-01-31'
        },
        riskLevel: 'MEDIUM',
        aiAnalysis: {
          anomalyScore: 0.3,
          riskFactors: ['bulk_access', 'administrative_account'],
          explanation: 'Bulk export flagged for review - administrative access'
        }
      }
    ];

    await AuditEntry.insertMany(demoAudits);
    console.log(`✅ Created ${demoAudits.length} demo audit entries`);

    console.log('\n🎉 Demo setup completed successfully!');
    console.log('📊 Demo data includes:');
    console.log('   - 3 sample patients with medical records');
    console.log('   - Sample audit entries with AI analysis');
    console.log('   - Different risk levels and user roles');
    console.log('\n🔐 Demo login credentials:');
    console.log('   - Username: admin');
    console.log('   - Password: admin123');

  } catch (error) {
    console.error('❌ Setup failed:', error.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('📡 Disconnected from MongoDB');
  }
}

setupDatabase();