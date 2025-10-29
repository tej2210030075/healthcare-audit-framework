const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import models
const AuditEntry = require('../backend/models/AuditEntry');
const Patient = require('../backend/models/Patient');

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ehr-audit', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

// Sample patients data
const samplePatients = [
  {
    patientId: 'P001',
    firstName: 'John',
    lastName: 'Doe',
    dateOfBirth: new Date('1985-03-15'),
    gender: 'Male',
    ssn: '123-45-6789',
    address: {
      street: '123 Main St',
      city: 'Anytown',
      state: 'CA',
      zipCode: '12345'
    },
    contactInfo: {
      phone: '555-0123',
      email: 'john.doe@email.com'
    },
    medicalHistory: {
      allergies: ['Penicillin'],
      conditions: ['Hypertension'],
      surgeries: []
    },
    createdBy: '1',
    lastModifiedBy: '1'
  },
  {
    patientId: 'P002',
    firstName: 'Jane',
    lastName: 'Smith',
    dateOfBirth: new Date('1990-07-22'),
    gender: 'Female',
    ssn: '987-65-4321',
    address: {
      street: '456 Oak Ave',
      city: 'Somewhere',
      state: 'NY',
      zipCode: '54321'
    },
    contactInfo: {
      phone: '555-0456',
      email: 'jane.smith@email.com'
    },
    medicalHistory: {
      allergies: [],
      conditions: ['Diabetes Type 2'],
      surgeries: ['Appendectomy (2018)']
    },
    createdBy: '1',
    lastModifiedBy: '1'
  },
  {
    patientId: 'P003',
    firstName: 'Robert',
    lastName: 'Johnson',
    dateOfBirth: new Date('1975-11-08'),
    gender: 'Male',
    ssn: '456-78-9123',
    address: {
      street: '789 Pine St',
      city: 'Elsewhere',
      state: 'TX',
      zipCode: '67890'
    },
    contactInfo: {
      phone: '555-0789',
      email: 'robert.johnson@email.com'
    },
    medicalHistory: {
      allergies: ['Shellfish'],
      conditions: ['Asthma'],
      surgeries: []
    },
    createdBy: '2',
    lastModifiedBy: '2'
  }
];

// Sample audit entries
const generateAuditEntries = (patients) => {
  const actions = ['VIEW', 'CREATE', 'UPDATE', 'EXPORT', 'SEARCH'];
  const resources = ['EHR-Demographics', 'EHR-Medical', 'EHR-Vitals', 'EHR-Lab'];
  const departments = ['Emergency', 'Cardiology', 'Internal Medicine', 'Nursing'];
  const userIds = ['1', '2'];
  
  const entries = [];
  
  // Generate entries for the last 30 days
  for (let i = 0; i < 50; i++) {
    const randomDate = new Date();
    randomDate.setDate(randomDate.getDate() - Math.floor(Math.random() * 30));
    
    const patientId = patients[Math.floor(Math.random() * patients.length)].patientId;
    const action = actions[Math.floor(Math.random() * actions.length)];
    const resource = resources[Math.floor(Math.random() * resources.length)];
    const userId = userIds[Math.floor(Math.random() * userIds.length)];
    const department = departments[Math.floor(Math.random() * departments.length)];
    
    // Generate some anomalous entries (10% chance)
    const isAnomalous = Math.random() < 0.1;
    const riskLevel = isAnomalous ? 
      (Math.random() < 0.5 ? 'HIGH' : 'MEDIUM') : 
      (Math.random() < 0.8 ? 'LOW' : 'MEDIUM');
    
    const entry = {
      userId,
      patientId,
      action,
      resource,
      ipAddress: `192.168.1.${Math.floor(Math.random() * 254) + 1}`,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      sessionId: `session_${Math.random().toString(36).substr(2, 9)}`,
      ehrSystem: 'Internal-EHR-v1.0',
      department,
      accessDuration: Math.floor(Math.random() * 300) + 30, // 30-330 seconds
      dataHash: require('crypto').createHash('sha256').update(`${userId}:${patientId}:${action}:${Date.now()}`).digest('hex'),
      createdAt: randomDate,
      aiAnalysis: {
        isAnomalous,
        riskLevel,
        confidenceScore: Math.random() * 0.4 + 0.6, // 0.6-1.0
        anomalyReasons: isAnomalous ? [
          'Unusual access time',
          'High frequency access pattern'
        ] : [],
        explanation: isAnomalous ? 
          'Access pattern deviates from normal user behavior' : 
          'Normal access pattern detected'
      }
    };
    
    entries.push(entry);
  }
  
  return entries;
};

async function populateData() {
  try {
    console.log('🗄️  Populating demo data...');
    
    // Clear existing data
    await AuditEntry.deleteMany({});
    await Patient.deleteMany({});
    console.log('✅ Cleared existing data');
    
    // Insert patients
    const insertedPatients = await Patient.insertMany(samplePatients);
    console.log(`✅ Inserted ${insertedPatients.length} patients`);
    
    // Generate and insert audit entries
    const auditEntries = generateAuditEntries(insertedPatients);
    const insertedEntries = await AuditEntry.insertMany(auditEntries);
    console.log(`✅ Inserted ${insertedEntries.length} audit entries`);
    
    console.log('🎉 Demo data population complete!');
    console.log('');
    console.log('📊 Summary:');
    console.log(`   - Patients: ${insertedPatients.length}`);
    console.log(`   - Audit Entries: ${insertedEntries.length}`);
    console.log(`   - Anomalies: ${auditEntries.filter(e => e.aiAnalysis.isAnomalous).length}`);
    console.log('');
    console.log('🌐 Refresh your browser to see the data!');
    
  } catch (error) {
    console.error('❌ Error populating data:', error);
  } finally {
    mongoose.connection.close();
  }
}

populateData();