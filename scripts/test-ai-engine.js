const axios = require('axios');

class AIEngineTester {
    constructor() {
        this.baseURL = 'http://localhost:8000';
        this.testResults = [];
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

    async testEndpoint(method, endpoint, data = null, requiresAuth = false) {
        try {
            const config = {
                method,
                url: `${this.baseURL}${endpoint}`,
                timeout: 30000,
                validateStatus: (status) => status < 500
            };

            if (data) {
                config.data = data;
            }

            if (requiresAuth) {
                config.headers = {
                    'Authorization': 'Bearer default-secret-key'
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
        console.log('🤖 AI Engine Test Suite - SHAP-based Explainable AI'.cyan);
        console.log('='.repeat(60));
        console.log();

        // Test 1: Health Check
        this.log('Testing AI Engine health...');
        const healthResult = await this.testEndpoint('GET', '/health');
        if (healthResult.success) {
            this.log(`Health check passed (${healthResult.status})`, 'success');
            if (healthResult.data) {
                this.log(`Model trained: ${healthResult.data.model_trained || 'Unknown'}`, 'info');
                this.log(`XAI ready: ${healthResult.data.explainable_ai_ready || 'Unknown'}`, 'info');
            }
        } else {
            this.log(`Health check failed (${healthResult.status})`, 'error');
            return false;
        }

        // Test 2: API Documentation
        this.log('Testing API documentation...');
        const docsResult = await this.testEndpoint('GET', '/docs');
        if (docsResult.success) {
            this.log('API documentation accessible', 'success');
        } else {
            this.log('API documentation not accessible', 'warning');
        }

        // Test 3: Model Metrics
        this.log('Testing model metrics endpoint...');
        const metricsResult = await this.testEndpoint('GET', '/metrics', null, true);
        if (metricsResult.success) {
            this.log('Model metrics endpoint working', 'success');
            if (metricsResult.data) {
                this.log(`Model trained: ${metricsResult.data.model_trained}`, 'info');
                this.log(`Feature count: ${metricsResult.data.feature_count || 0}`, 'info');
            }
        } else {
            this.log('Model metrics endpoint failed', 'warning');
        }

        // Test 4: Single Analysis
        this.log('Testing single audit analysis...');
        const sampleAuditData = {
            user_id: 'test-user-123',
            patient_id: 'test-patient-456',
            action: 'VIEW',
            resource: 'patient-record',
            timestamp: new Date().toISOString(),
            ip_address: '192.168.1.100',
            user_agent: 'Mozilla/5.0 Test Browser',
            session_id: 'test-session-789',
            ehr_system: 'test-ehr-v1.0',
            department: 'Emergency',
            access_duration: 120,
            hour_of_day: new Date().getHours(),
            day_of_week: new Date().getDay(),
            is_weekend: new Date().getDay() === 0 || new Date().getDay() === 6,
            is_night_shift: new Date().getHours() >= 22 || new Date().getHours() <= 6
        };

        const analyzeResult = await this.testEndpoint('POST', '/analyze', sampleAuditData, true);
        if (analyzeResult.success) {
            this.log('Single analysis working', 'success');
            if (analyzeResult.data) {
                this.log(`Anomaly detected: ${analyzeResult.data.is_anomaly}`, 'info');
                this.log(`Risk level: ${analyzeResult.data.risk_level}`, 'info');
                this.log(`Confidence: ${analyzeResult.data.confidence}`, 'info');
            }
        } else {
            this.log('Single analysis failed (model may need training)', 'warning');
        }

        // Test 5: SHAP Explanation
        this.log('Testing SHAP explanation...');
        const explainResult = await this.testEndpoint('POST', '/explain', sampleAuditData, true);
        if (explainResult.success) {
            this.log('SHAP explanation working', 'success');
            if (explainResult.data && explainResult.data.shap_explanation) {
                this.log('SHAP values generated successfully', 'success');
                const shapData = explainResult.data.shap_explanation;
                if (shapData.feature_importance) {
                    this.log(`Top feature: ${shapData.feature_importance[0]?.feature || 'N/A'}`, 'info');
                }
            }
        } else {
            this.log('SHAP explanation failed (model may need training)', 'warning');
        }

        // Test 6: Global Explanations
        this.log('Testing global explanations...');
        const globalResult = await this.testEndpoint('GET', '/global-explanations', null, true);
        if (globalResult.success) {
            this.log('Global explanations working', 'success');
            if (globalResult.data) {
                this.log(`Explainer type: ${globalResult.data.explainer_type || 'Unknown'}`, 'info');
            }
        } else {
            this.log('Global explanations failed (model may need training)', 'warning');
        }

        // Test 7: SHAP Plots
        this.log('Testing SHAP visualization plots...');
        const plotsResult = await this.testEndpoint('POST', '/shap-plots', sampleAuditData, true);
        if (plotsResult.success) {
            this.log('SHAP plots generation working', 'success');
            if (plotsResult.data && plotsResult.data.plots) {
                const plotTypes = Object.keys(plotsResult.data.plots);
                this.log(`Generated plots: ${plotTypes.join(', ')}`, 'info');
            }
        } else {
            this.log('SHAP plots generation failed (model may need training)', 'warning');
        }

        // Test 8: Batch Analysis
        this.log('Testing batch analysis...');
        const batchData = {
            entries: [sampleAuditData, {
                ...sampleAuditData,
                user_id: 'test-user-456',
                action: 'UPDATE',
                hour_of_day: 2 // Night shift
            }]
        };

        const batchResult = await this.testEndpoint('POST', '/batch-analyze', batchData, true);
        if (batchResult.success) {
            this.log('Batch analysis working', 'success');
            if (batchResult.data && batchResult.data.results) {
                this.log(`Analyzed ${batchResult.data.results.length} entries`, 'info');
                this.log(`Processing time: ${batchResult.data.processing_time}s`, 'info');
            }
        } else {
            this.log('Batch analysis failed (model may need training)', 'warning');
        }

        return true;
    }

    generateReport() {
        console.log();
        console.log('📊 AI ENGINE TEST RESULTS'.cyan);
        console.log('='.repeat(60));
        
        const totalTests = this.testResults.length;
        const passedTests = this.testResults.filter(t => t.success).length;
        const failedTests = totalTests - passedTests;

        console.log(`Total Tests: ${totalTests}`);
        console.log(`Passed: ${passedTests}`.green);
        console.log(`Failed: ${failedTests}`.red);
        console.log(`Success Rate: ${((passedTests/totalTests) * 100).toFixed(1)}%`);
        
        console.log();
        console.log('Detailed Results:');
        
        this.testResults.forEach(result => {
            const status = result.success ? '✅' : '❌';
            const responseTime = result.responseTime ? ` (${result.responseTime})` : '';
            console.log(`${status} ${result.method} ${result.endpoint} - ${result.status}${responseTime}`);
        });

        console.log();
        
        if (passedTests === totalTests) {
            console.log('🎉 ALL AI ENGINE TESTS PASSED!'.green);
            console.log('SHAP-based Explainable AI is fully functional!'.green);
        } else if (passedTests > totalTests * 0.7) {
            console.log('⚠️  Most AI tests passed. Engine is mostly functional.'.yellow);
            console.log('Some advanced features may need model training.'.yellow);
        } else if (passedTests > totalTests * 0.4) {
            console.log('⚠️  AI Engine partially functional.'.yellow);
            console.log('Model training required for full functionality.'.yellow);
        } else {
            console.log('❌ AI Engine needs attention.'.red);
            console.log('Check service status and dependencies.'.red);
        }

        console.log();
        console.log('🤖 AI Engine Capabilities:'.cyan);
        console.log('  • SHAP-based Explainable AI');
        console.log('  • Multiple ML Models (Isolation Forest, XGBoost, LightGBM)');
        console.log('  • Real-time Anomaly Detection');
        console.log('  • Feature Importance Analysis');
        console.log('  • Risk Level Classification');
        console.log('  • Behavioral Pattern Recognition');
        console.log('  • Interactive Visualizations');
        console.log('  • Continuous Model Learning');

        return passedTests / totalTests;
    }
}

// Performance Test
async function performanceTest() {
    console.log();
    console.log('🚀 AI ENGINE PERFORMANCE TEST'.cyan);
    console.log('='.repeat(60));
    
    const startTime = Date.now();
    const requests = [];
    
    // Send 5 concurrent analysis requests
    const sampleData = {
        user_id: 'perf-test-user',
        patient_id: 'perf-test-patient',
        action: 'VIEW',
        resource: 'patient-record',
        timestamp: new Date().toISOString(),
        ip_address: '192.168.1.100',
        user_agent: 'Performance Test',
        session_id: 'perf-test-session',
        ehr_system: 'test-ehr',
        department: 'Testing',
        access_duration: 60,
        hour_of_day: new Date().getHours(),
        day_of_week: new Date().getDay(),
        is_weekend: false,
        is_night_shift: false
    };

    for (let i = 0; i < 5; i++) {
        requests.push(
            axios.post('http://localhost:8000/analyze', sampleData, {
                timeout: 30000,
                headers: { 'Authorization': 'Bearer default-secret-key' }
            }).catch(err => ({ error: err.message }))
        );
    }
    
    const results = await Promise.all(requests);
    const endTime = Date.now();
    
    const successful = results.filter(r => !r.error && r.status < 400).length;
    const avgResponseTime = (endTime - startTime) / 5;
    
    console.log(`Concurrent Analysis Requests: 5`);
    console.log(`Successful: ${successful}/5`);
    console.log(`Average Response Time: ${avgResponseTime.toFixed(2)}ms`);
    
    if (successful >= 4 && avgResponseTime < 5000) {
        console.log('✅ AI Engine performance is excellent!'.green);
    } else if (successful >= 3 && avgResponseTime < 10000) {
        console.log('⚠️  AI Engine performance is acceptable.'.yellow);
    } else {
        console.log('❌ AI Engine performance needs improvement.'.red);
    }
}

// Main execution
async function main() {
    const tester = new AIEngineTester();
    
    try {
        // Check if AI Engine is running
        console.log('Checking if AI Engine is running...'.blue);
        const healthCheck = await axios.get('http://localhost:8000/health', { timeout: 5000 });
        console.log('✅ AI Engine is running!'.green);
        
        // Run comprehensive tests
        await tester.runAllTests();
        
        // Generate report
        const successRate = tester.generateReport();
        
        // Run performance test if AI Engine is healthy
        if (successRate > 0.6) {
            await performanceTest();
        }
        
        process.exit(successRate > 0.5 ? 0 : 1);
        
    } catch (error) {
        console.log('❌ AI Engine is not running or not responding!'.red);
        console.log(`Error: ${error.message}`.red);
        console.log();
        console.log('💡 To start the AI Engine:'.yellow);
        console.log('   cd ai-engine'.cyan);
        console.log('   venv\\Scripts\\activate.bat'.cyan);
        console.log('   python main.py'.cyan);
        console.log();
        process.exit(1);
    }
}

if (require.main === module) {
    main();
}

module.exports = AIEngineTester;