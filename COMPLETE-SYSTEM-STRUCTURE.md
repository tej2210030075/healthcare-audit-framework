# 🏥 EHR Audit Framework - Complete System Structure

## 📁 Project Directory Structure

```
D:\Project01\
├── 📂 backend/                          # Node.js Backend API
│   ├── 📂 middleware/
│   │   ├── auth.js                      # JWT Authentication middleware
│   │   └── logging.js                   # Request logging middleware
│   ├── 📂 models/
│   │   ├── AuditEntry.js               # Audit log data model
│   │   ├── InMemoryAuditEntry.js       # In-memory audit model
│   │   └── Patient.js                  # Patient EHR data model
│   ├── 📂 routes/
│   │   ├── ai.js                       # AI/ML analysis endpoints
│   │   ├── audit.js                    # Audit logging endpoints
│   │   ├── auth.js                     # Authentication endpoints
│   │   ├── blockchain.js               # Blockchain integration endpoints
│   │   ├── dashboard.js                # Dashboard data endpoints
│   │   └── ehr.js                      # EHR system endpoints
│   ├── 📂 services/
│   │   └── aiService.js                # AI service integration
│   └── server.js                       # Main Express server
│
├── 📂 frontend/                         # React Frontend Application
│   ├── 📂 public/
│   │   └── index.html                  # Main HTML template
│   ├── 📂 src/
│   │   ├── 📂 components/
│   │   │   ├── Navbar.js               # Top navigation bar
│   │   │   └── Sidebar.js              # Side navigation menu
│   │   ├── 📂 context/
│   │   │   └── AuthContext.js          # Authentication state management
│   │   ├── 📂 pages/
│   │   │   ├── AnomalyDetection.js     # AI anomaly detection page
│   │   │   ├── Dashboard.js            # Main dashboard page
│   │   │   ├── EHRSystem.js            # Electronic Health Records interface
│   │   │   ├── ExplainableAI.js        # SHAP-based AI explanations
│   │   │   ├── Login.js                # User authentication page
│   │   │   └── Settings.js             # System settings page
│   │   ├── 📂 services/
│   │   │   └── api.js                  # API communication service
│   │   ├── App.js                      # Main React application
│   │   └── App-simple.js               # Simplified app version
│   └── package.json                    # Frontend dependencies
│
├── 📂 ai-engine/                       # Python AI/ML Engine
│   ├── 📂 venv/                        # Python virtual environment
│   ├── anomaly_detector.py             # Core anomaly detection algorithms
│   ├── explainable_ai.py               # Traditional explainable AI
│   ├── shap_explainer.py               # SHAP-based explainable AI
│   ├── main.py                         # FastAPI server
│   └── requirements.txt                # Python dependencies
│
├── 📂 blockchain/                      # Blockchain Integration
│   ├── 📂 smart-contracts/
│   │   ├── AuditLogger.sol             # Basic audit logging contract
│   │   └── EnhancedAuditLogger.sol     # Advanced audit contract with RBAC
│   └── blockchain-service.js           # Blockchain service integration
│
├── 📂 scripts/                         # Utility Scripts
│   ├── backend-health-check.js         # Backend system health checker
│   ├── check-mongodb.js                # MongoDB connection tester
│   ├── quick-test.js                   # Quick system test
│   ├── seed-sample-patients.js         # Sample patient data seeder
│   ├── setup-ai-engine.bat             # AI engine setup script
│   ├── start-dev.js                    # Development server starter
│   ├── start-fixed.js                  # Fixed startup script
│   ├── start-simple.js                 # Simple startup script
│   ├── system-health-check.js          # Comprehensive system health check
│   └── test-backend.js                 # Backend testing suite
│
├── 📂 logs/                            # System Logs (auto-created)
│   ├── auth.log                        # Authentication logs
│   ├── audit.log                       # Audit trail logs
│   ├── ai-service.log                  # AI engine logs
│   ├── blockchain-routes.log           # Blockchain operation logs
│   ├── combined.log                    # Combined system logs
│   ├── dashboard-routes.log            # Dashboard access logs
│   ├── ehr.log                         # EHR system logs
│   └── error.log                       # Error logs
│
├── 📄 Configuration Files
├── .env                                # Environment variables
├── .env.example                        # Environment template
├── package.json                        # Node.js project configuration
├── DEPLOYMENT.md                       # Deployment instructions
├── project-structure.md                # Project structure documentation
└── EHR-AUDIT-SYSTEM-OVERVIEW.md       # System overview documentation

├── 📄 Startup Scripts
├── quick-start.bat                     # Comprehensive Windows startup
├── start-all.bat                       # Windows startup script
├── start-all.sh                        # Linux/Mac startup script
├── stop-all.bat                        # Windows stop script
├── stop-all.sh                         # Linux/Mac stop script
└── check-backend.bat                   # Backend health checker

├── 📄 Documentation
├── README.md                           # Main project documentation
├── install-mongodb-windows.md          # MongoDB installation guide
├── COMPLETE-SYSTEM-STRUCTURE.md        # This file
└── EHR-AUDIT-SYSTEM-OVERVIEW.md       # Comprehensive system overview

└── 📄 Test Files
    ├── test-backend.js                 # Backend testing
    ├── test-page.html                  # Frontend testing
    └── setup.js                       # System setup
```

## 🔧 System Architecture

### **1. Backend API (Node.js + Express)**
```
Port: 3000
Technology: Node.js, Express.js, MongoDB, JWT
Purpose: RESTful API server for all system operations
```

**Key Components:**
- **Authentication System**: JWT-based user authentication
- **Audit Logging**: Comprehensive audit trail for all EHR access
- **EHR Management**: Patient data management and access control
- **AI Integration**: Interface with Python AI engine
- **Blockchain Integration**: Smart contract interaction
- **Dashboard APIs**: Real-time analytics and reporting

### **2. Frontend Application (React)**
```
Port: 3001
Technology: React.js, Material-UI, React Query
Purpose: Web-based user interface for the EHR audit system
```

**Key Features:**
- **Dashboard**: Real-time monitoring and analytics
- **EHR System**: Patient search, view, and management
- **Anomaly Detection**: AI-powered suspicious activity detection
- **Explainable AI**: SHAP-based explanations for AI decisions
- **Authentication**: Secure login and session management
- **Settings**: System configuration and user preferences

### **3. AI Engine (Python + FastAPI)**
```
Port: 8000
Technology: Python, FastAPI, SHAP, Scikit-learn, XGBoost
Purpose: AI-powered anomaly detection with explainable AI
```

**AI Capabilities:**
- **Anomaly Detection**: Multiple algorithms (Isolation Forest, XGBoost, LightGBM)
- **SHAP Explanations**: Feature importance and decision explanations
- **Behavioral Analysis**: User pattern recognition
- **Risk Assessment**: Automated risk level classification
- **Model Training**: Continuous learning from new data
- **Visualization**: SHAP plots and feature importance charts

### **4. Blockchain Layer (Solidity)**
```
Technology: Solidity Smart Contracts
Purpose: Immutable audit trail and compliance automation
```

**Smart Contract Features:**
- **Audit Logging**: Permanent record of all EHR access
- **Role-Based Access**: Admin, Auditor, User permissions
- **Batch Processing**: Efficient bulk audit operations
- **Emergency Access**: Break-glass procedures
- **Compliance Alerts**: Automated high-risk activity flagging
- **Verification System**: Audit integrity checking

## 🌐 API Endpoints Structure

### **Authentication Endpoints**
```
POST   /api/auth/login          # User login
POST   /api/auth/logout         # User logout
GET    /api/auth/me             # Get current user
POST   /api/auth/refresh        # Refresh JWT token
```

### **EHR System Endpoints**
```
GET    /api/ehr/patients/search      # Search patients
GET    /api/ehr/patients/:id         # Get patient details
POST   /api/ehr/patients             # Create new patient
PUT    /api/ehr/patients/:id         # Update patient
```

### **Audit Management Endpoints**
```
POST   /api/audit/log               # Log audit entry
GET    /api/audit/entries           # Get audit entries
GET    /api/audit/stats             # Get audit statistics
PUT    /api/audit/entries/:id/review # Review audit entry
GET    /api/audit/user/:id/pattern  # Get user patterns
```

### **AI Analysis Endpoints**
```
GET    /api/ai/metrics             # Get AI model metrics
POST   /api/ai/analyze             # Analyze single entry
POST   /api/ai/batch-analyze       # Batch analyze entries
POST   /api/ai/retrain             # Retrain AI model
GET    /api/ai/explain/:id         # Get AI explanation
GET    /api/ai/global-explanations # Get global explanations
GET    /api/ai/anomaly-trends      # Get anomaly trends
GET    /api/ai/model-status        # Get model status
```

### **Blockchain Endpoints**
```
GET    /api/blockchain/status       # Network status
GET    /api/blockchain/audit/:id    # Get blockchain audit
POST   /api/blockchain/verify/:id   # Verify audit integrity
GET    /api/blockchain/metrics      # Blockchain metrics
GET    /api/blockchain/transactions # Transaction history
POST   /api/blockchain/sync         # Sync to blockchain
GET    /api/blockchain/health       # Health check
```

### **Dashboard Endpoints**
```
GET    /api/dashboard/overview      # Dashboard overview
GET    /api/dashboard/realtime      # Real-time metrics
GET    /api/dashboard/compliance    # Compliance report
GET    /api/dashboard/export        # Export audit data
```

## 🗄️ Database Structure

### **MongoDB Collections**

#### **AuditEntry Collection**
```javascript
{
  _id: ObjectId,
  userId: String,
  patientId: String,
  action: String, // VIEW, CREATE, UPDATE, DELETE, etc.
  resource: String,
  ipAddress: String,
  userAgent: String,
  sessionId: String,
  dataHash: String,
  ehrSystem: String,
  department: String,
  accessDuration: Number,
  createdAt: Date,
  aiAnalysis: {
    isAnomalous: Boolean,
    anomalyScore: Number,
    riskLevel: String, // LOW, MEDIUM, HIGH, CRITICAL
    confidence: String,
    explanation: String,
    keyFactors: Array
  },
  blockchainTxHash: String,
  blockchainBlockNumber: Number,
  blockchainConfirmed: Boolean,
  reviewed: Boolean,
  reviewedBy: String,
  reviewedAt: Date,
  flagged: Boolean,
  flagReason: String
}
```

#### **Patient Collection**
```javascript
{
  _id: ObjectId,
  patientId: String,
  firstName: String,
  lastName: String,
  dateOfBirth: Date,
  gender: String,
  ssn: String,
  address: Object,
  contactInfo: Object,
  insurance: Object,
  medicalHistory: Array,
  allergies: Array,
  medications: Array,
  vitals: Array,
  visits: Array,
  labResults: Array,
  accessLog: Array,
  privacySettings: Object,
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

## 🔐 Security Features

### **Authentication & Authorization**
- **JWT Tokens**: Secure session management
- **Role-Based Access**: Admin, Auditor, User roles
- **Password Hashing**: bcrypt encryption
- **Session Timeout**: Automatic logout

### **Data Protection**
- **Encryption at Rest**: MongoDB encryption
- **Encryption in Transit**: HTTPS/TLS
- **Data Integrity**: Blockchain verification
- **Audit Logging**: Complete access trail

### **HIPAA Compliance**
- **Access Controls**: Restricted patient data access
- **Audit Trails**: Complete activity logging
- **Data Minimization**: Only necessary data exposed
- **Privacy Settings**: Patient-specific access controls

## 🤖 AI/ML Features

### **Anomaly Detection Models**
- **Isolation Forest**: Unsupervised anomaly detection
- **XGBoost**: Gradient boosting for classification
- **LightGBM**: Fast gradient boosting
- **Feature Engineering**: Time-based and behavioral features

### **SHAP Explainable AI**
- **Feature Importance**: SHAP value calculations
- **Local Explanations**: Individual prediction explanations
- **Global Explanations**: Model behavior insights
- **Visualizations**: Waterfall, force, and bar plots
- **Risk Assessment**: Automated risk level classification

## 🚀 Deployment Options

### **Development Mode**
```bash
# Quick start (recommended)
quick-start.bat

# Manual start
npm run dev                    # Backend
cd frontend && npm start       # Frontend
cd ai-engine && python main.py # AI Engine
```

### **Production Mode**
```bash
# Build frontend
cd frontend && npm run build

# Start production servers
npm start                      # Backend
serve -s frontend/build        # Frontend
cd ai-engine && python main.py # AI Engine
```

## 📊 Monitoring & Analytics

### **Real-time Dashboards**
- **System Health**: Service status monitoring
- **Activity Feeds**: Live access tracking
- **Anomaly Alerts**: Immediate notifications
- **Performance Metrics**: Response time tracking

### **Compliance Reports**
- **Audit Statistics**: Access pattern analysis
- **Risk Assessment**: Threat level evaluation
- **Department Analytics**: Usage by department
- **Trend Analysis**: Historical pattern recognition

## 🔧 Configuration

### **Environment Variables (.env)**
```env
# Database
MONGODB_URI=mongodb://localhost:27017/ehr-audit
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=24h

# AI Engine
AI_ENGINE_URL=http://localhost:8000
AI_ANALYSIS_ENABLED=true

# Frontend
FRONTEND_URL=http://localhost:3001

# Security
BCRYPT_ROUNDS=12
SESSION_TIMEOUT=3600
```

## 📋 Testing & Validation

### **Backend Testing**
```bash
# Comprehensive backend test
node scripts/test-backend.js

# Quick health check
check-backend.bat

# System health check
node scripts/system-health-check.js
```

### **Frontend Testing**
```bash
cd frontend
npm test
```

### **AI Engine Testing**
```bash
cd ai-engine
python -m pytest
```

This complete system provides a comprehensive, production-ready EHR audit framework with AI-powered anomaly detection, blockchain integration, and HIPAA-compliant security features.