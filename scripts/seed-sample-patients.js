const mongoose = require('mongoose');
const Patient = require('../backend/models/Patient');
require('dotenv').config();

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
      zipCode: '12345',
      country: 'USA'
    },
    contactInfo: {
      phone: '555-0123',
      email: 'john.doe@email.com',
      emergencyContact: {
        name: 'Jane Doe',
        phone: '555-0124',
        relationship: 'Spouse'
      }
    },
    insurance: {
      provider: 'Blue Cross Blue Shield',
      policyNumber: 'BC123456789',
      groupNumber: 'GRP001'
    },
    medicalHistory: [
      {
        condition: 'Hypertension',
        diagnosedDate: new Date('2020-01-15'),
        status: 'Active',
        notes: 'Well controlled with medication'
      },
      {
        condition: 'Type 2 Diabetes',
        diagnosedDate: new Date('2019-06-20'),
        status: 'Active',
        notes: 'Managed with diet and medication'
      }
    ],
    allergies: [
      {
        allergen: 'Penicillin',
        severity: 'Severe',
        reaction: 'Anaphylaxis'
      }
    ],
    medications: [
      {
        name: 'Lisinopril',
        dosage: '10mg',
        frequency: 'Once daily',
        prescribedBy: 'Dr. Smith',
        startDate: new Date('2020-01-15'),
        status: 'Active'
      },
      {
        name: 'Metformin',
        dosage: '500mg',
        frequency: 'Twice daily',
        prescribedBy: 'Dr. Johnson',
        startDate: new Date('2019-06-20'),
        status: 'Active'
      }
    ],
    vitals: [
      {
        recordedAt: new Date('2024-01-15'),
        bloodPressure: { systolic: 130, diastolic: 85 },
        heartRate: 72,
        temperature: 98.6,
        weight: 180,
        height: 70,
        bmi: 25.8,
        recordedBy: 'Nurse Williams'
      }
    ],
    visits: [
      {
        visitId: 'V001',
        date: new Date('2024-01-15'),
        type: 'Routine',
        provider: 'Dr. Smith',
        department: 'Internal Medicine',
        chiefComplaint: 'Annual checkup',
        diagnosis: 'Routine examination, stable chronic conditions',
        treatment: 'Continue current medications',
        notes: 'Patient doing well, vitals stable',
        followUpRequired: true,
        followUpDate: new Date('2024-07-15')
      }
    ],
    createdBy: 'admin',
    lastModifiedBy: 'admin'
  },
  {
    patientId: 'P002',
    firstName: 'Sarah',
    lastName: 'Johnson',
    dateOfBirth: new Date('1992-08-22'),
    gender: 'Female',
    ssn: '987-65-4321',
    address: {
      street: '456 Oak Ave',
      city: 'Springfield',
      state: 'IL',
      zipCode: '62701',
      country: 'USA'
    },
    contactInfo: {
      phone: '555-0456',
      email: 'sarah.johnson@email.com',
      emergencyContact: {
        name: 'Michael Johnson',
        phone: '555-0457',
        relationship: 'Brother'
      }
    },
    insurance: {
      provider: 'Aetna',
      policyNumber: 'AET987654321',
      groupNumber: 'GRP002'
    },
    medicalHistory: [
      {
        condition: 'Asthma',
        diagnosedDate: new Date('2010-05-10'),
        status: 'Active',
        notes: 'Exercise-induced, well controlled'
      }
    ],
    allergies: [
      {
        allergen: 'Shellfish',
        severity: 'Moderate',
        reaction: 'Hives and swelling'
      }
    ],
    medications: [
      {
        name: 'Albuterol Inhaler',
        dosage: '90mcg',
        frequency: 'As needed',
        prescribedBy: 'Dr. Brown',
        startDate: new Date('2010-05-10'),
        status: 'Active'
      }
    ],
    vitals: [
      {
        recordedAt: new Date('2024-01-10'),
        bloodPressure: { systolic: 115, diastolic: 75 },
        heartRate: 68,
        temperature: 98.4,
        weight: 135,
        height: 65,
        bmi: 22.5,
        recordedBy: 'Nurse Davis'
      }
    ],
    visits: [
      {
        visitId: 'V002',
        date: new Date('2024-01-10'),
        type: 'Follow-up',
        provider: 'Dr. Brown',
        department: 'Pulmonology',
        chiefComplaint: 'Asthma follow-up',
        diagnosis: 'Well-controlled asthma',
        treatment: 'Continue current inhaler',
        notes: 'No recent exacerbations',
        followUpRequired: true,
        followUpDate: new Date('2024-07-10')
      }
    ],
    createdBy: 'admin',
    lastModifiedBy: 'admin'
  },
  {
    patientId: 'P003',
    firstName: 'Robert',
    lastName: 'Wilson',
    dateOfBirth: new Date('1978-12-05'),
    gender: 'Male',
    ssn: '456-78-9123',
    address: {
      street: '789 Pine St',
      city: 'Portland',
      state: 'OR',
      zipCode: '97201',
      country: 'USA'
    },
    contactInfo: {
      phone: '555-0789',
      email: 'robert.wilson@email.com',
      emergencyContact: {
        name: 'Lisa Wilson',
        phone: '555-0790',
        relationship: 'Wife'
      }
    },
    insurance: {
      provider: 'Kaiser Permanente',
      policyNumber: 'KP456789123',
      groupNumber: 'GRP003'
    },
    medicalHistory: [
      {
        condition: 'High Cholesterol',
        diagnosedDate: new Date('2021-03-12'),
        status: 'Active',
        notes: 'Familial hypercholesterolemia'
      }
    ],
    allergies: [],
    medications: [
      {
        name: 'Atorvastatin',
        dosage: '20mg',
        frequency: 'Once daily at bedtime',
        prescribedBy: 'Dr. Lee',
        startDate: new Date('2021-03-12'),
        status: 'Active'
      }
    ],
    vitals: [
      {
        recordedAt: new Date('2024-01-08'),
        bloodPressure: { systolic: 125, diastolic: 80 },
        heartRate: 75,
        temperature: 98.7,
        weight: 195,
        height: 72,
        bmi: 26.4,
        recordedBy: 'Nurse Thompson'
      }
    ],
    visits: [
      {
        visitId: 'V003',
        date: new Date('2024-01-08'),
        type: 'Routine',
        provider: 'Dr. Lee',
        department: 'Cardiology',
        chiefComplaint: 'Cholesterol follow-up',
        diagnosis: 'Hyperlipidemia, improving',
        treatment: 'Continue statin therapy',
        notes: 'Cholesterol levels improving',
        followUpRequired: true,
        followUpDate: new Date('2024-04-08')
      }
    ],
    createdBy: 'admin',
    lastModifiedBy: 'admin'
  }
];

async function seedPatients() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ehr-audit', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('Connected to MongoDB');

    // Clear existing patients (optional)
    await Patient.deleteMany({});
    console.log('Cleared existing patients');

    // Insert sample patients
    const insertedPatients = await Patient.insertMany(samplePatients);
    console.log(`Inserted ${insertedPatients.length} sample patients`);

    // Display inserted patients
    insertedPatients.forEach(patient => {
      console.log(`- ${patient.fullName} (ID: ${patient.patientId})`);
    });

    console.log('Sample patient data seeded successfully!');

  } catch (error) {
    console.error('Error seeding patient data:', error);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed');
  }
}

// Run the seeding function
if (require.main === module) {
  seedPatients();
}

module.exports = { seedPatients, samplePatients };