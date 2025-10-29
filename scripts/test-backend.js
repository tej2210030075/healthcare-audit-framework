const axios = require('axios');
const colors = require('colors');

class BackendTester {
    constructor() {
        this.baseURL = 'http://localhost:3000';
        this.token = null;
        this.testResults = [];
    }

    log(message, type = 'info') {
        const timestamp = new Date().toLocaleTimeString();
        switch(type) {
            case 'success':
                console.log(`[${timestamp}] ✅ ${message}`.green);
                break;
            case 'error':
                console.log(`[${timestamp}] ❌ ${message}`.red);
                break;
            case 'warning':
                console.log(`[${timestamp}] ⚠️  ${message}`.yellow);
                break;
            case 'info':
            default:
                console.log(`[${timestamp}] ℹ️  ${message}`.blue);
                break;
        }
    }

    async testEndpoint(method, endpoint, data = null, requiresAuth = false) {
        try {
            const config = {
                method,
                url: `${this.baseURL}${endpoint}`,
                timeout: 10000,
                validateStatus: (status) => status < 500
            };

            if (data) {
                config.data = data;
            }

            if (requiresAuth && this.token) {
                config.headers = {
                    'Authorization': `Bearer ${this.token}`
                };
            }

            const response = await axios(config);
            
            this.testResults.push({
                endpoint,
                method,
                status: response.status,
                success: response.status < 400,
                responseTime: response.headers['x-response-time'] || 'N/A'
            });

            return {
                success: response.status < 400,
                status: response.status,
                data: response.data
            };

        } catch (error) {
            this.testResults.push({
                endpoint,
                method,
                status: error.response?.status || 'ERROR',
                success: false,
                error: error.message
            });

            return {
                success: false,
                status: error.response?.status || 'ERROR',
                error: error.message
            };
        }
    }

    async runAllTests() {
        console.log('🏥 EHR Audit Framework - Backend Testing Suite'.cyan.bold);
        console.log('='.repeat(60).cyan);
        console.log();

        // Test 1: Health Check
        this.log('Testing health endpoint...');
        const healthResult = await this.testEndpoint('GET', '/health');
        if (healthResult.success) {
            this.log(`Health check passed (${healthResult.status})`, 'success');
        } else {
            this.log(`Health check failed (${healthResult.status})`, 'error');
            return false;
        }

        // Test 2: Authentication
        this.log('Testing authentication...');
        const loginResult = await this.testEndpoint('POST', '/api/auth/login', {
            username: 'admin',
            password: 'secret123'
        });

        if (loginResult.success && loginResult.data.token) {
            this.token = loginResult.data.token;
            this.log(`Authentication successful`, 'success');
        } else {
            this.log(`Authentication failed (${loginResult.status})`, 'error');
            return false;
        }

        // Test 3: Protected Routes
        this.log('Testing protected routes...');
        
        const protectedTests = [
            { method: 'GET', endpoint: '/api/audit/entries', name: 'Audit Entries' },
            { method: 'GET', endpoint: '/api/dashboard/overview', name: 'Dashboard Overview' },
            { method: 'GET', endpoint: '/api/ai/metrics', name: 'AI Metrics' },
            { method: 'GET', endpoint: '/api/blockchain/status', name: 'Blockchain Status' }
        ];

        for (const test of protectedTests) {
            const result = await this.testEndpoint(test.method, test.endpoint, null, true);
            if (result.success) {
                this.log(`${test.name} endpoint working (${result.status})`, 'success');
            } else {
                this.log(`${test.name} endpoint failed (${result.status})`, 'warning');
            }
        }

        // Test 4: EHR System
        this.log('Testing EHR system...');
        const ehrResult = await this.testEndpoint('GET', '/api/ehr/patients/search?q=John', null, true);
        if (ehrResult.success) {
            this.log(`EHR patient search working (${ehrResult.status})`, 'success');
        } else {
            this.log(`EHR patient search failed (${ehrResult.status})`, 'warning');
        }

        // Test 5: Database Connection
        this.log('Testing database operations...');
        const auditLogResult = await this.testEndpoint('POST', '/api/audit/log', {
            userId: 'test-user',
            patientId: 'test-patient',
            action: 'VIEW',
            resource: 'test-resource',
            ipAddress: '127.0.0.1',
            userAgent: 'test-agent',
            sessionId: 'test-session',
            ehrSystem: 'test-system',
            department: 'test-dept'
        }, true);

        if (auditLogResult.success) {
            this.log(`Database operations working (${auditLogResult.status})`, 'success');
        } else {
            this.log(`Database operations failed (${auditLogResult.status})`, 'warning');
        }

        return true;
    }

    generateReport() {
        console.log();
        console.log('📊 TEST RESULTS SUMMARY'.cyan.bold);
        console.log('='.repeat(60).cyan);
        
        const totalTests = this.testResults.length;
        const passedTests = this.testResults.filter(t => t.success).length;
        const failedTests = totalTests - passedTests;

        console.log(`Total Tests: ${totalTests}`);
        console.log(`Passed: ${passedTests}`.green);
        console.log(`Failed: ${failedTests}`.red);
        console.log(`Success Rate: ${((passedTests/totalTests) * 100).toFixed(1)}%`);
        
        console.log();
        console.log('Detailed Results:'.yellow);
        
        this.testResults.forEach(result => {
            const status = result.success ? '✅' : '❌';
            const responseTime = result.responseTime ? ` (${result.responseTime})` : '';
            console.log(`${status} ${result.method} ${result.endpoint} - ${result.status}${responseTime}`);
        });

        console.log();
        
        if (passedTests === totalTests) {
            console.log('🎉 ALL TESTS PASSED! Backend is working perfectly!'.green.bold);
        } else if (passedTests > totalTests * 0.7) {
            console.log('⚠️  Most tests passed. Backend is mostly functional.'.yellow.bold);
        } else {
            console.log('❌ Many tests failed. Backend needs attention.'.red.bold);
        }

        return passedTests / totalTests;
    }
}

// Performance Test
async function performanceTest() {
    console.log();
    console.log('🚀 PERFORMANCE TEST'.cyan.bold);
    console.log('='.repeat(60).cyan);
    
    const startTime = Date.now();
    const requests = [];
    
    // Send 10 concurrent health check requests
    for (let i = 0; i < 10; i++) {
        requests.push(
            axios.get('http://localhost:3000/health', { timeout: 5000 })
                .catch(err => ({ error: err.message }))
        );
    }
    
    const results = await Promise.all(requests);
    const endTime = Date.now();
    
    const successful = results.filter(r => !r.error).length;
    const avgResponseTime = (endTime - startTime) / 10;
    
    console.log(`Concurrent Requests: 10`);
    console.log(`Successful: ${successful}/10`);
    console.log(`Average Response Time: ${avgResponseTime.toFixed(2)}ms`);
    
    if (successful === 10 && avgResponseTime < 1000) {
        console.log('✅ Performance test passed!'.green);
    } else {
        console.log('⚠️  Performance could be improved.'.yellow);
    }
}

// Main execution
async function main() {
    const tester = new BackendTester();
    
    try {
        // Check if backend is running
        console.log('Checking if backend is running...'.blue);
        const healthCheck = await axios.get('http://localhost:3000/health', { timeout: 5000 });
        console.log('✅ Backend is running!'.green);
        
        // Run comprehensive tests
        await tester.runAllTests();
        
        // Generate report
        const successRate = tester.generateReport();
        
        // Run performance test if backend is healthy
        if (successRate > 0.8) {
            await performanceTest();
        }
        
        process.exit(successRate === 1 ? 0 : 1);
        
    } catch (error) {
        console.log('❌ Backend is not running or not responding!'.red.bold);
        console.log(`Error: ${error.message}`.red);
        console.log();
        console.log('💡 To start the backend:'.yellow);
        console.log('   npm run dev'.cyan);
        console.log();
        process.exit(1);
    }
}

if (require.main === module) {
    main();
}

module.exports = BackendTester;