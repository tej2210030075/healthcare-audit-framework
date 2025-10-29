const mongoose = require('mongoose');
const { MongoClient } = require('mongodb');
require('dotenv').config();

class MongoDBTester {
    constructor() {
        this.mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/ehr-audit';
        this.dbName = 'ehr-audit';
    }

    log(message, type = 'info') {
        const timestamp = new Date().toLocaleTimeString();
        const colors = {
            success: '\x1b[32m', // Green
            error: '\x1b[31m',   // Red
            warning: '\x1b[33m', // Yellow
            info: '\x1b[36m',    // Cyan
            reset: '\x1b[0m'     // Reset
        };

        const color = colors[type] || colors.info;
        const icon = {
            success: '✅',
            error: '❌',
            warning: '⚠️',
            info: 'ℹ️'
        }[type] || 'ℹ️';

        console.log(`${color}[${timestamp}] ${icon} ${message}${colors.reset}`);
    }

    async checkMongoDBService() {
        this.log('Checking if MongoDB service is running...', 'info');
        
        try {
            // Try to connect with a short timeout
            const client = new MongoClient(this.mongoUri, {
                serverSelectionTimeoutMS: 3000,
                connectTimeoutMS: 3000
            });

            await client.connect();
            
            // Test the connection
            await client.db('admin').admin().ping();
            
            this.log('MongoDB service is running and accessible', 'success');
            
            // Get server info
            const serverInfo = await client.db('admin').admin().serverStatus();
            this.log(`MongoDB Version: ${serverInfo.version}`, 'info');
            this.log(`Uptime: ${Math.floor(serverInfo.uptime / 60)} minutes`, 'info');
            
            await client.close();
            return true;
            
        } catch (error) {
            this.log('MongoDB service is not running or not accessible', 'error');
            this.log(`Error: ${error.message}`, 'error');
            
            if (error.message.includes('ECONNREFUSED')) {
                this.log('MongoDB service is not started', 'warning');
                this.log('Please start MongoDB service:', 'info');
                this.log('  Windows: net start MongoDB', 'info');
                this.log('  Or start MongoDB Compass and connect', 'info');
            }
            
            return false;
        }
    }

    async testMongooseConnection() {
        this.log('Testing Mongoose connection...', 'info');
        
        try {
            // Connect using Mongoose (same as your app)
            await mongoose.connect(this.mongoUri, {
                useNewUrlParser: true,
                useUnifiedTopology: true,
                serverSelectionTimeoutMS: 5000
            });

            this.log('Mongoose connected successfully', 'success');
            
            // Test database operations
            const connection = mongoose.connection;
            this.log(`Connected to database: ${connection.name}`, 'info');
            this.log(`Connection state: ${connection.readyState === 1 ? 'Connected' : 'Not Connected'}`, 'info');
            
            // List collections
            const collections = await connection.db.listCollections().toArray();
            this.log(`Found ${collections.length} collections in database`, 'info');
            
            if (collections.length > 0) {
                this.log('Collections:', 'info');
                collections.forEach(col => {
                    console.log(`  - ${col.name}`);
                });
            }
            
            await mongoose.connection.close();
            return true;
            
        } catch (error) {
            this.log('Mongoose connection failed', 'error');
            this.log(`Error: ${error.message}`, 'error');
            return false;
        }
    }

    async testDatabaseOperations() {
        this.log('Testing database operations...', 'info');
        
        try {
            await mongoose.connect(this.mongoUri, {
                useNewUrlParser: true,
                useUnifiedTopology: true
            });

            // Test schema and model creation
            const testSchema = new mongoose.Schema({
                name: String,
                timestamp: { type: Date, default: Date.now }
            });

            const TestModel = mongoose.model('ConnectionTest', testSchema);

            // Test write operation
            const testDoc = new TestModel({ name: 'Connection Test' });
            await testDoc.save();
            this.log('Write operation successful', 'success');

            // Test read operation
            const foundDoc = await TestModel.findById(testDoc._id);
            if (foundDoc) {
                this.log('Read operation successful', 'success');
            }

            // Test update operation
            foundDoc.name = 'Updated Test';
            await foundDoc.save();
            this.log('Update operation successful', 'success');

            // Test delete operation
            await TestModel.findByIdAndDelete(testDoc._id);
            this.log('Delete operation successful', 'success');

            // Clean up test collection
            await TestModel.collection.drop();
            this.log('Test collection cleaned up', 'info');

            await mongoose.connection.close();
            return true;

        } catch (error) {
            this.log('Database operations failed', 'error');
            this.log(`Error: ${error.message}`, 'error');
            
            try {
                await mongoose.connection.close();
            } catch (closeError) {
                // Ignore close errors
            }
            
            return false;
        }
    }

    async checkExistingData() {
        this.log('Checking existing application data...', 'info');
        
        try {
            await mongoose.connect(this.mongoUri, {
                useNewUrlParser: true,
                useUnifiedTopology: true
            });

            // Check for existing collections
            const db = mongoose.connection.db;
            
            // Check patients collection
            try {
                const patientCount = await db.collection('patients').countDocuments();
                this.log(`Patients collection: ${patientCount} documents`, patientCount > 0 ? 'success' : 'warning');
            } catch (error) {
                this.log('Patients collection: Not found', 'warning');
            }

            // Check audit entries collection
            try {
                const auditCount = await db.collection('auditentries').countDocuments();
                this.log(`Audit entries collection: ${auditCount} documents`, auditCount > 0 ? 'success' : 'warning');
            } catch (error) {
                this.log('Audit entries collection: Not found', 'warning');
            }

            // Check database stats
            const stats = await db.stats();
            this.log(`Database size: ${(stats.dataSize / 1024 / 1024).toFixed(2)} MB`, 'info');
            this.log(`Storage size: ${(stats.storageSize / 1024 / 1024).toFixed(2)} MB`, 'info');

            await mongoose.connection.close();
            return true;

        } catch (error) {
            this.log('Failed to check existing data', 'error');
            this.log(`Error: ${error.message}`, 'error');
            return false;
        }
    }

    async runFullTest() {
        console.log('🏥 MongoDB Connection Test Suite');
        console.log('=' .repeat(50));
        console.log();

        this.log(`Testing connection to: ${this.mongoUri}`, 'info');
        console.log();

        let allTestsPassed = true;

        // Test 1: Check MongoDB Service
        this.log('TEST 1: MongoDB Service Status', 'info');
        const serviceRunning = await this.checkMongoDBService();
        if (!serviceRunning) {
            allTestsPassed = false;
            this.log('Skipping remaining tests - MongoDB service not available', 'warning');
            return false;
        }
        console.log();

        // Test 2: Mongoose Connection
        this.log('TEST 2: Mongoose Connection', 'info');
        const mongooseConnected = await this.testMongooseConnection();
        if (!mongooseConnected) {
            allTestsPassed = false;
        }
        console.log();

        // Test 3: Database Operations
        this.log('TEST 3: Database Operations', 'info');
        const operationsWorking = await this.testDatabaseOperations();
        if (!operationsWorking) {
            allTestsPassed = false;
        }
        console.log();

        // Test 4: Existing Data
        this.log('TEST 4: Existing Application Data', 'info');
        await this.checkExistingData();
        console.log();

        // Summary
        console.log('📊 TEST SUMMARY');
        console.log('=' .repeat(50));
        
        if (allTestsPassed) {
            this.log('🎉 ALL TESTS PASSED! MongoDB is working perfectly!', 'success');
            this.log('Your application can connect to MongoDB successfully', 'success');
        } else {
            this.log('❌ Some tests failed. MongoDB needs attention.', 'error');
            this.log('Check the errors above and fix them before running your application', 'warning');
        }

        console.log();
        this.log('💡 Quick MongoDB Commands:', 'info');
        console.log('  Start MongoDB: net start MongoDB');
        console.log('  Stop MongoDB: net stop MongoDB');
        console.log('  MongoDB Compass: Connect to mongodb://localhost:27017');
        console.log('  Check status: sc query MongoDB');

        return allTestsPassed;
    }
}

// Run the test if called directly
if (require.main === module) {
    const tester = new MongoDBTester();
    tester.runFullTest()
        .then(success => {
            process.exit(success ? 0 : 1);
        })
        .catch(error => {
            console.error('Test suite failed:', error);
            process.exit(1);
        });
}

module.exports = MongoDBTester;