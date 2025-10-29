const axios = require('axios');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

class SystemHealthChecker {
    constructor() {
        this.services = {
            mongodb: { url: process.env.MONGODB_URI || 'mongodb://localhost:27017/ehr-audit', status: 'unknown' },
            backend: { url: 'http://localhost:3000/health', status: 'unknown' },
            frontend: { url: 'http://localhost:3001', status: 'unknown' },
            aiEngine: { url: 'http://localhost:8000/health', status: 'unknown' }
        };
        this.results = {};
    }

    async checkMongoDB() {
        console.log('🔍 Checking MongoDB connection...');
        try {
            await mongoose.connect(this.services.mongodb.url, {
                useNewUrlParser: true,
                useUnifiedTopology: true,
                serverSelectionTimeoutMS: 5000
            });
            
            const adminDb = mongoose.connection.db.admin();
            const result = await adminDb.ping();
            
            this.services.mongodb.status = 'healthy';
            this.results.mongodb = {
                status: 'healthy',
                message: 'MongoDB connection successful',
                details: {
                    database: mongoose.connection.name,
                    host: mongoose.connection.host,
                    port: mongoose.connection.port
                }
            };
            
            await mongoose.connection.close();
            console.log('✅ MongoDB: Connected successfully');
            
        } catch (error) {
            this.services.mongodb.status = 'unhealthy';
            this.results.mongodb = {
                status: 'unhealthy',
                message: 'MongoDB connection failed',
                error: error.message
            };
            console.log('❌ MongoDB: Connection failed -', error.message);
        }
    }

    async checkHTTPService(serviceName, url, timeout = 10000) {
        console.log(`🔍 Checking ${serviceName}...`);
        try {
            const response = await axios.get(url, { 
                timeout,
                validateStatus: (status) => status < 500
            });
            
            this.services[serviceName].status = 'healthy';
            this.results[serviceName] = {
                status: 'healthy',
                message: `${serviceName} is responding`,
                details: {
                    statusCode: response.status,
                    responseTime: response.headers['x-response-time'] || 'N/A',
                    data: response.data
                }
            };
            console.log(`✅ ${serviceName}: Responding (${response.status})`);
            
        } catch (error) {
            this.services[serviceName].status = 'unhealthy';
            this.results[serviceName] = {
                status: 'unhealthy',
                message: `${serviceName} is not responding`,
                error: error.code === 'ECONNREFUSED' ? 'Service not running' : error.message
            };
            console.log(`❌ ${serviceName}: Not responding -`, error.message);
        }
    }

    async checkFileSystem() {
        console.log('🔍 Checking file system...');
        const requiredFiles = [
            'package.json',
            'backend/server.js',
            'frontend/package.json',
            'ai-engine/main.py',
            'ai-engine/requirements.txt',
            '.env'
        ];

        const requiredDirs = [
            'backend',
            'frontend',
            'ai-engine',
            'blockchain',
            'scripts'
        ];

        const fileSystemResults = {
            files: {},
            directories: {},
            permissions: {}
        };

        // Check files
        for (const file of requiredFiles) {
            try {
                const stats = fs.statSync(file);
                fileSystemResults.files[file] = {
                    exists: true,
                    size: stats.size,
                    modified: stats.mtime
                };
            } catch (error) {
                fileSystemResults.files[file] = {
                    exists: false,
                    error: error.message
                };
            }
        }

        // Check directories
        for (const dir of requiredDirs) {
            try {
                const stats = fs.statSync(dir);
                fileSystemResults.directories[dir] = {
                    exists: true,
                    isDirectory: stats.isDirectory()
                };
            } catch (error) {
                fileSystemResults.directories[dir] = {
                    exists: false,
                    error: error.message
                };
            }
        }

        // Check logs directory
        try {
            if (!fs.existsSync('logs')) {
                fs.mkdirSync('logs');
                console.log('📁 Created logs directory');
            }
            fileSystemResults.directories['logs'] = { exists: true, created: true };
        } catch (error) {
            fileSystemResults.directories['logs'] = { exists: false, error: error.message };
        }

        this.results.filesystem = fileSystemResults;
        
        const missingFiles = Object.entries(fileSystemResults.files)
            .filter(([file, info]) => !info.exists)
            .map(([file]) => file);
            
        const missingDirs = Object.entries(fileSystemResults.directories)
            .filter(([dir, info]) => !info.exists)
            .map(([dir]) => dir);

        if (missingFiles.length === 0 && missingDirs.length === 0) {
            console.log('✅ File System: All required files and directories present');
        } else {
            console.log('⚠️  File System: Missing files or directories');
            if (missingFiles.length > 0) {
                console.log('   Missing files:', missingFiles.join(', '));
            }
            if (missingDirs.length > 0) {
                console.log('   Missing directories:', missingDirs.join(', '));
            }
        }
    }

    async checkDependencies() {
        console.log('🔍 Checking dependencies...');
        const dependencyResults = {};

        // Check Node.js dependencies
        try {
            const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
            const nodeModulesExists = fs.existsSync('node_modules');
            
            dependencyResults.nodejs = {
                packageJson: !!packageJson,
                nodeModules: nodeModulesExists,
                dependencies: Object.keys(packageJson.dependencies || {}).length,
                devDependencies: Object.keys(packageJson.devDependencies || {}).length
            };
        } catch (error) {
            dependencyResults.nodejs = { error: error.message };
        }

        // Check Frontend dependencies
        try {
            const frontendPackageJson = JSON.parse(fs.readFileSync('frontend/package.json', 'utf8'));
            const frontendNodeModulesExists = fs.existsSync('frontend/node_modules');
            
            dependencyResults.frontend = {
                packageJson: !!frontendPackageJson,
                nodeModules: frontendNodeModulesExists,
                dependencies: Object.keys(frontendPackageJson.dependencies || {}).length
            };
        } catch (error) {
            dependencyResults.frontend = { error: error.message };
        }

        // Check Python dependencies
        try {
            const requirementsExists = fs.existsSync('ai-engine/requirements.txt');
            const venvExists = fs.existsSync('ai-engine/venv');
            
            dependencyResults.python = {
                requirements: requirementsExists,
                virtualEnv: venvExists
            };
        } catch (error) {
            dependencyResults.python = { error: error.message };
        }

        this.results.dependencies = dependencyResults;
        console.log('✅ Dependencies: Check completed');
    }

    async checkEnvironment() {
        console.log('🔍 Checking environment configuration...');
        
        const envResults = {
            envFile: fs.existsSync('.env'),
            envExampleFile: fs.existsSync('.env.example'),
            variables: {}
        };

        if (envResults.envFile) {
            const requiredEnvVars = [
                'MONGODB_URI',
                'JWT_SECRET',
                'AI_ENGINE_URL',
                'NODE_ENV'
            ];

            for (const envVar of requiredEnvVars) {
                envResults.variables[envVar] = {
                    exists: !!process.env[envVar],
                    value: process.env[envVar] ? '[SET]' : '[NOT SET]'
                };
            }
        }

        this.results.environment = envResults;
        
        if (envResults.envFile) {
            console.log('✅ Environment: Configuration file found');
        } else {
            console.log('⚠️  Environment: .env file not found');
        }
    }

    async runFullHealthCheck() {
        console.log('🏥 EHR Audit Framework - System Health Check');
        console.log('=' .repeat(50));
        console.log();

        const startTime = Date.now();

        // Run all checks
        await this.checkFileSystem();
        await this.checkDependencies();
        await this.checkEnvironment();
        await this.checkMongoDB();
        await this.checkHTTPService('backend', this.services.backend.url);
        await this.checkHTTPService('aiEngine', this.services.aiEngine.url);
        await this.checkHTTPService('frontend', this.services.frontend.url, 5000);

        const endTime = Date.now();
        const duration = endTime - startTime;

        // Generate summary
        const summary = this.generateSummary(duration);
        
        // Save results to file
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const reportPath = `logs/health-check-${timestamp}.json`;
        
        try {
            fs.writeFileSync(reportPath, JSON.stringify({
                timestamp: new Date().toISOString(),
                duration: duration,
                summary: summary,
                results: this.results
            }, null, 2));
            console.log(`📄 Health check report saved to: ${reportPath}`);
        } catch (error) {
            console.log('⚠️  Could not save health check report:', error.message);
        }

        return summary;
    }

    generateSummary(duration) {
        console.log();
        console.log('📊 HEALTH CHECK SUMMARY');
        console.log('=' .repeat(50));

        const serviceStatuses = Object.entries(this.services).map(([name, service]) => ({
            name,
            status: service.status
        }));

        const healthyServices = serviceStatuses.filter(s => s.status === 'healthy').length;
        const totalServices = serviceStatuses.length;
        const overallHealth = healthyServices === totalServices ? 'HEALTHY' : 
                             healthyServices > totalServices / 2 ? 'DEGRADED' : 'UNHEALTHY';

        console.log(`Overall System Health: ${overallHealth}`);
        console.log(`Services Status: ${healthyServices}/${totalServices} healthy`);
        console.log(`Check Duration: ${duration}ms`);
        console.log();

        serviceStatuses.forEach(service => {
            const icon = service.status === 'healthy' ? '✅' : 
                        service.status === 'unhealthy' ? '❌' : '⚠️';
            console.log(`${icon} ${service.name}: ${service.status.toUpperCase()}`);
        });

        console.log();
        
        if (overallHealth !== 'HEALTHY') {
            console.log('🔧 RECOMMENDATIONS:');
            
            serviceStatuses.forEach(service => {
                if (service.status !== 'healthy') {
                    switch (service.name) {
                        case 'mongodb':
                            console.log('- Start MongoDB service');
                            console.log('- Check MongoDB connection string in .env');
                            break;
                        case 'backend':
                            console.log('- Start backend server: npm run dev');
                            console.log('- Check for port conflicts on 3000');
                            break;
                        case 'frontend':
                            console.log('- Start frontend: cd frontend && npm start');
                            console.log('- Check for port conflicts on 3001');
                            break;
                        case 'aiEngine':
                            console.log('- Start AI engine: cd ai-engine && python main.py');
                            console.log('- Check Python dependencies installation');
                            break;
                    }
                }
            });
        } else {
            console.log('🎉 All systems are operational!');
            console.log('🌐 Access the application at: http://localhost:3001');
            console.log('👤 Default login: admin / secret123');
        }

        console.log();

        return {
            overallHealth,
            healthyServices,
            totalServices,
            duration,
            timestamp: new Date().toISOString(),
            services: serviceStatuses
        };
    }
}

// Run health check if called directly
if (require.main === module) {
    const checker = new SystemHealthChecker();
    checker.runFullHealthCheck()
        .then(summary => {
            process.exit(summary.overallHealth === 'HEALTHY' ? 0 : 1);
        })
        .catch(error => {
            console.error('Health check failed:', error);
            process.exit(1);
        });
}

module.exports = SystemHealthChecker;