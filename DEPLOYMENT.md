# EHR Audit Framework - Deployment Guide

## Overview
This guide covers the deployment of the Explainable AI-Driven Blockchain Framework for Transparent and Secure EHR Access Auditing.

## Prerequisites

### System Requirements
- **Operating System**: Linux (Ubuntu 20.04+ recommended), macOS, or Windows
- **Node.js**: Version 16.x or higher
- **Python**: Version 3.8 or higher
- **MongoDB**: Version 5.0 or higher
- **Docker**: Optional, for containerized deployment
- **Blockchain Network**: Ethereum-compatible network (Ganache for development)

### Hardware Requirements
- **Minimum**: 4GB RAM, 2 CPU cores, 50GB storage
- **Recommended**: 8GB RAM, 4 CPU cores, 100GB SSD storage
- **Production**: 16GB RAM, 8 CPU cores, 500GB SSD storage

## Installation Steps

### 1. Clone and Setup
```bash
git clone <repository-url>
cd ehr-audit-framework
cp .env.example .env
```

### 2. Configure Environment Variables
Edit `.env` file with your specific configuration:

```bash
# Database
MONGODB_URI=mongodb://localhost:27017/ehr-audit

# Security
JWT_SECRET=your-super-secret-jwt-key-here
DATA_ENCRYPTION_KEY=your-32-character-encryption-key

# Blockchain (for development)
BLOCKCHAIN_RPC_URL=http://localhost:8545
AUDIT_CONTRACT_ADDRESS=0x1234567890123456789012345678901234567890

# AI Engine
AI_ENGINE_API_KEY=your-secret-ai-api-key
```

### 3. Install Dependencies

#### Backend Dependencies
```bash
npm install
```

#### Frontend Dependencies
```bash
cd frontend
npm install
cd ..
```

#### AI Engine Dependencies
```bash
cd ai-engine
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
cd ..
```

### 4. Database Setup

#### MongoDB Setup
```bash
# Ubuntu/Debian
sudo apt-get install mongodb

# macOS
brew install mongodb-community

# Start MongoDB
sudo systemctl start mongod  # Linux
brew services start mongodb-community  # macOS
```

#### Create Database Indexes
```bash
node scripts/create-indexes.js
```

### 5. Blockchain Setup (Development)

#### Install Ganache CLI
```bash
npm install -g ganache-cli
```

#### Start Local Blockchain
```bash
ganache-cli --deterministic --accounts 10 --host 0.0.0.0 --port 8545
```

#### Deploy Smart Contracts
```bash
cd blockchain
npm install
npx truffle migrate --network development
cd ..
```

### 6. Start Services

#### Development Mode
```bash
# Start all services
node scripts/start-dev.js

# Or start individually:
npm run dev          # Backend API
cd frontend && npm start  # Frontend
cd ai-engine && python main.py  # AI Engine
```

#### Production Mode
```bash
# Build frontend
cd frontend
npm run build
cd ..

# Start backend
NODE_ENV=production npm start
```

## Production Deployment

### Docker Deployment

#### 1. Build Docker Images
```bash
# Backend
docker build -t ehr-audit-backend .

# Frontend
docker build -t ehr-audit-frontend ./frontend

# AI Engine
docker build -t ehr-audit-ai ./ai-engine
```

#### 2. Docker Compose
```yaml
version: '3.8'
services:
  mongodb:
    image: mongo:5.0
    volumes:
      - mongodb_data:/data/db
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: password

  backend:
    image: ehr-audit-backend
    ports:
      - "3000:3000"
    environment:
      - MONGODB_URI=mongodb://mongodb:27017/ehr-audit
    depends_on:
      - mongodb

  ai-engine:
    image: ehr-audit-ai
    ports:
      - "8000:8000"

  frontend:
    image: ehr-audit-frontend
    ports:
      - "80:80"
    depends_on:
      - backend

volumes:
  mongodb_data:
```

### Kubernetes Deployment

#### 1. Create Kubernetes Manifests
```yaml
# mongodb-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: mongodb
spec:
  replicas: 1
  selector:
    matchLabels:
      app: mongodb
  template:
    metadata:
      labels:
        app: mongodb
    spec:
      containers:
      - name: mongodb
        image: mongo:5.0
        ports:
        - containerPort: 27017
        env:
        - name: MONGO_INITDB_ROOT_USERNAME
          value: "admin"
        - name: MONGO_INITDB_ROOT_PASSWORD
          valueFrom:
            secretKeyRef:
              name: mongodb-secret
              key: password
```

#### 2. Deploy to Kubernetes
```bash
kubectl apply -f k8s/
```

### Cloud Deployment (AWS)

#### 1. Infrastructure Setup
```bash
# Using Terraform
cd terraform/
terraform init
terraform plan
terraform apply
```

#### 2. ECS Deployment
```bash
# Build and push to ECR
aws ecr get-login-password --region us-west-2 | docker login --username AWS --password-stdin <account>.dkr.ecr.us-west-2.amazonaws.com

docker build -t ehr-audit-backend .
docker tag ehr-audit-backend:latest <account>.dkr.ecr.us-west-2.amazonaws.com/ehr-audit-backend:latest
docker push <account>.dkr.ecr.us-west-2.amazonaws.com/ehr-audit-backend:latest
```

## Security Configuration

### 1. SSL/TLS Setup
```bash
# Generate SSL certificates
openssl req -x509 -nodes -days 365 -newkey rsa:2048 -keyout private.key -out certificate.crt

# Update .env
SSL_ENABLED=true
SSL_CERT_PATH=/path/to/certificate.crt
SSL_KEY_PATH=/path/to/private.key
```

### 2. Firewall Configuration
```bash
# Ubuntu UFW
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw allow 3000/tcp  # Backend API (internal)
sudo ufw deny 27017/tcp  # MongoDB (internal only)
sudo ufw enable
```

### 3. Database Security
```bash
# MongoDB authentication
use admin
db.createUser({
  user: "auditAdmin",
  pwd: "securePassword",
  roles: ["readWrite", "dbAdmin"]
})
```

## Monitoring and Logging

### 1. Application Monitoring
```bash
# Install PM2 for process management
npm install -g pm2

# Start with PM2
pm2 start ecosystem.config.js
pm2 startup
pm2 save
```

### 2. Log Management
```bash
# Configure log rotation
sudo nano /etc/logrotate.d/ehr-audit

# Content:
/var/log/ehr-audit/*.log {
    daily
    rotate 30
    compress
    delaycompress
    missingok
    notifempty
    create 644 www-data www-data
}
```

### 3. Health Checks
```bash
# Setup health check endpoints
curl http://localhost:3000/health
curl http://localhost:8000/health
```

## Backup and Recovery

### 1. Database Backup
```bash
# MongoDB backup
mongodump --uri="mongodb://localhost:27017/ehr-audit" --out=/backup/$(date +%Y%m%d)

# Automated backup script
#!/bin/bash
BACKUP_DIR="/backup/mongodb"
DATE=$(date +%Y%m%d_%H%M%S)
mongodump --uri="$MONGODB_URI" --out="$BACKUP_DIR/$DATE"
find $BACKUP_DIR -type d -mtime +30 -exec rm -rf {} +
```

### 2. Application Backup
```bash
# Backup application files
tar -czf /backup/ehr-audit-$(date +%Y%m%d).tar.gz /opt/ehr-audit-framework
```

## Performance Optimization

### 1. Database Optimization
```javascript
// Create indexes for better performance
db.audit_entries.createIndex({ "userId": 1, "createdAt": -1 })
db.audit_entries.createIndex({ "patientId": 1, "createdAt": -1 })
db.audit_entries.createIndex({ "aiAnalysis.isAnomalous": 1, "createdAt": -1 })
```

### 2. Application Optimization
```bash
# Enable compression
npm install compression

# Use Redis for caching
npm install redis
```

### 3. Load Balancing
```nginx
# Nginx configuration
upstream backend {
    server 127.0.0.1:3000;
    server 127.0.0.1:3001;
}

server {
    listen 80;
    location / {
        proxy_pass http://backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## Troubleshooting

### Common Issues

#### 1. MongoDB Connection Issues
```bash
# Check MongoDB status
sudo systemctl status mongod

# Check logs
sudo tail -f /var/log/mongodb/mongod.log

# Restart MongoDB
sudo systemctl restart mongod
```

#### 2. AI Engine Issues
```bash
# Check Python dependencies
pip list

# Reinstall dependencies
pip install -r requirements.txt --force-reinstall

# Check AI engine logs
tail -f logs/ai-service.log
```

#### 3. Blockchain Connection Issues
```bash
# Check Ganache status
ps aux | grep ganache

# Restart Ganache
ganache-cli --deterministic --accounts 10 --host 0.0.0.0 --port 8545
```

### Performance Issues
```bash
# Monitor system resources
htop
iostat -x 1
free -h

# Monitor application logs
tail -f logs/combined.log
```

## Maintenance

### Regular Tasks
1. **Daily**: Check system health and logs
2. **Weekly**: Update dependencies and security patches
3. **Monthly**: Database maintenance and optimization
4. **Quarterly**: Security audit and penetration testing

### Update Procedure
```bash
# Backup before update
./scripts/backup.sh

# Update dependencies
npm update
pip install -r requirements.txt --upgrade

# Run tests
npm test

# Deploy updates
pm2 restart all
```

## Support and Documentation

### Additional Resources
- [API Documentation](./docs/api.md)
- [Architecture Guide](./docs/architecture.md)
- [Security Guidelines](./docs/security.md)
- [Troubleshooting Guide](./docs/troubleshooting.md)

### Getting Help
- Create an issue in the repository
- Check the documentation
- Review logs for error messages
- Contact the development team

## Compliance Notes

### HIPAA Compliance
- Ensure all data is encrypted at rest and in transit
- Implement proper access controls and audit logging
- Regular security assessments and updates
- Staff training on data handling procedures

### Data Retention
- Configure automatic data archival after 7 years
- Implement secure data deletion procedures
- Maintain audit trails for compliance reporting