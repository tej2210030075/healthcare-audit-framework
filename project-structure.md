# Project Structure

```
ehr-audit-framework/
├── blockchain/                 # Blockchain components
│   ├── smart-contracts/       # Smart contracts for audit logging
│   ├── network-config/        # Blockchain network configuration
│   └── api/                   # Blockchain API layer
├── ai-engine/                 # AI/ML components
│   ├── models/                # ML models for anomaly detection
│   ├── explainable-ai/        # XAI implementations
│   ├── training/              # Model training scripts
│   └── inference/             # Real-time inference engine
├── ehr-integration/           # EHR system connectors
│   ├── connectors/            # Various EHR system adapters
│   ├── data-mappers/          # Data transformation utilities
│   └── api-gateway/           # EHR API gateway
├── security/                  # Security framework
│   ├── encryption/            # Encryption utilities
│   ├── authentication/       # Auth mechanisms
│   └── compliance/            # HIPAA compliance tools
├── backend/                   # Main backend services
│   ├── api/                   # REST API endpoints
│   ├── services/              # Business logic services
│   ├── database/              # Database models and migrations
│   └── middleware/            # Authentication, logging middleware
├── frontend/                  # Web dashboard
│   ├── src/                   # React application source
│   ├── components/            # Reusable UI components
│   └── pages/                 # Dashboard pages
├── monitoring/                # Monitoring and alerting
│   ├── metrics/               # Performance metrics
│   ├── alerts/                # Alert configurations
│   └── logs/                  # Log aggregation
├── docs/                      # Documentation
├── tests/                     # Test suites
└── deployment/                # Deployment configurations
```