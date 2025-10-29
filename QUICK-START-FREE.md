# 🚀 Quick Start - Free Version

This is a completely **FREE** version that runs entirely on your local machine with no paid services required.

## What You Get
- ✅ Complete healthcare audit system
- ✅ AI anomaly detection
- ✅ Blockchain audit logging
- ✅ Interactive dashboard
- ✅ Sample patient data
- ✅ No cloud services needed
- ✅ No API keys required

## 5-Minute Setup

### Step 1: Install Prerequisites (Free)
```bash
# Install Node.js (free)
# Download from: https://nodejs.org

# Install MongoDB Community (free)
# Download from: https://www.mongodb.com/try/download/community

# Install Python (free)
# Download from: https://www.python.org/downloads
```

### Step 2: Clone & Setup
```bash
# Clone the project
git clone <your-repo-url>
cd healthcare-audit-framework

# Install all dependencies
npm install

# Setup Python AI engine
cd ai-engine
pip install -r requirements.txt
cd ..

# Create environment file
copy .env.example .env
```

### Step 3: Start Everything
```bash
# Option A: Use our one-click starter
npm run start-free

# Option B: Manual start (3 terminals)
# Terminal 1: Backend
npm start

# Terminal 2: AI Engine  
cd ai-engine && python main.py

# Terminal 3: Frontend
cd frontend && npm start
```

### Step 4: Access the System
- 🌐 **Dashboard**: http://localhost:3001
- 🔐 **Login**: admin / admin123
- 📊 **Demo Data**: Automatically loaded

## Free Features Included

### 🏥 Healthcare System
- Patient management
- Medical records
- Access tracking
- Audit logging

### 🤖 AI Analysis
- Anomaly detection
- Risk scoring
- Pattern analysis
- Explainable AI

### ⛓️ Blockchain
- Local blockchain
- Smart contracts
- Immutable audit trail
- Verification system

### 📈 Dashboard
- Real-time monitoring
- Analytics
- Compliance reports
- Alert system

## No Paid Services Required
- ❌ No AWS/Azure/GCP needed
- ❌ No MongoDB Atlas subscription
- ❌ No API keys required
- ❌ No cloud hosting fees
- ✅ Everything runs locally
- ✅ 100% free forever

## Troubleshooting

### MongoDB Issues
```bash
# Start MongoDB manually
mongod --dbpath ./data/db

# Or use our helper
npm run start-mongodb
```

### Port Conflicts
```bash
# Check what's using ports
netstat -ano | findstr :3000
netstat -ano | findstr :3001
netstat -ano | findstr :8000

# Kill processes if needed
taskkill /PID <process-id> /F
```

### Python Issues
```bash
# Install Python packages
pip install pandas scikit-learn numpy flask

# Or use requirements
pip install -r ai-engine/requirements.txt
```

## Demo Credentials
- **Admin**: admin / admin123
- **Doctor**: doctor / doctor123
- **Auditor**: auditor / auditor123

## Sample Data
The system comes with:
- 50+ sample patients
- Medical histories
- Access logs
- Audit entries
- AI training data

## Next Steps
1. Explore the dashboard
2. Try different user roles
3. Generate audit reports
4. Test AI anomaly detection
5. View blockchain records

## Support
- 📖 Check the full documentation
- 🐛 Report issues on GitHub
- 💬 Join our community discussions

**Ready to go? Run `npm run start-free` and visit http://localhost:3001**