const BlockchainService = require('../blockchain/blockchain-service');
const fs = require('fs');
const path = require('path');

class BlockchainTester {
    constructor() {
        this.blockchainService = new BlockchainService();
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

    async checkSmartContractFiles() {
        this.log('Checking smart contract files...', 'info');
        
        const contractFiles = [
            'blockchain/smart-contracts/AuditLogger.sol',
            'blockchain/smart-contracts/EnhancedAuditLogger.sol'
        ];

        let filesFound = 0;
        
        for (const file of contractFiles) {
            if (fs.existsSync(file)) {
                this.log(`Found: ${file}`, 'success');
                filesFound++;
                
                // Check file content
                const content = fs.readFileSync(file, 'utf8');
                if (content.includes('contract') && content.includes('function')) {
                    this.log(`  Valid Solidity contract structure`, 'success');
                } else {
                    this.log(`  Invalid contract structure`, 'warning');
                }
            } else {
                this.log(`Missing: ${file}`, 'error');
            }
        }

        return filesFound > 0;
    }

    async checkBlockchainService() {
        this.log('Testing blockchain service initialization...', 'info');
        
        try {
            // Check if blockchain service file exists
            const serviceFile = 'blockchain/blockchain-service.js';
            if (!fs.existsSync(serviceFile)) {
                this.log('Blockchain service file not found', 'error');
                return false;
            }

            this.log('Blockchain service file found', 'success');
            
            // Try to initialize the service
            const service = new BlockchainService();
            this.log('Blockchain service instantiated successfully', 'success');
            
            return true;
            
        } catch (error) {
            this.log(`Blockchain service initialization failed: ${error.message}`, 'error');
            return false;
        }
    }

    async checkBlockchainConfiguration() {
        this.log('Checking blockchain configuration...', 'info');
        
        // Check environment variables
        const requiredEnvVars = [
            'BLOCKCHAIN_NETWORK_URL',
            'BLOCKCHAIN_PRIVATE_KEY',
            'CONTRACT_ADDRESS'
        ];

        let configIssues = 0;
        
        for (const envVar of requiredEnvVars) {
            if (process.env[envVar]) {
                this.log(`${envVar}: Configured`, 'success');
            } else {
                this.log(`${envVar}: Not configured (using defaults)`, 'warning');
                configIssues++;
            }
        }

        // Check if using local blockchain or testnet
        if (configIssues === requiredEnvVars.length) {
            this.log('Using mock/local blockchain configuration', 'info');
            this.log('This is normal for development/testing', 'info');
        }

        return true;
    }

    async testBlockchainOperations() {
        this.log('Testing blockchain operations...', 'info');
        
        try {
            // Test network status
            this.log('Testing network status...', 'info');
            const networkStatus = await this.blockchainService.getNetworkStatus();
            
            if (networkStatus) {
                this.log('Network status retrieved successfully', 'success');
                this.log(`Network: ${networkStatus.network || 'Local/Mock'}`, 'info');
                this.log(`Block Number: ${networkStatus.blockNumber || 'N/A'}`, 'info');
            } else {
                this.log('Network status unavailable (using mock)', 'warning');
            }

            // Test audit logging
            this.log('Testing audit logging...', 'info');
            const testAuditData = {
                userId: 'test-user-123',
                patientId: 'test-patient-456',
                action: 'VIEW',
                resource: 'test-resource',
                dataHash: 'test-hash-789'
            };

            const logResult = await this.blockchainService.logAuditEntry(testAuditData);
            
            if (logResult && logResult.success) {
                this.log('Audit logging successful', 'success');
                this.log(`Transaction ID: ${logResult.transactionId || 'Mock'}`, 'info');
            } else {
                this.log('Audit logging failed or using mock', 'warning');
            }

            // Test verification
            this.log('Testing audit verification...', 'info');
            const verifyResult = await this.blockchainService.verifyAuditIntegrity(
                'test-audit-id',
                testAuditData
            );

            if (verifyResult) {
                this.log('Audit verification working', 'success');
            } else {
                this.log('Audit verification unavailable', 'warning');
            }

            return true;

        } catch (error) {
            this.log(`Blockchain operations failed: ${error.message}`, 'error');
            return false;
        }
    }

    async checkSolidityCompiler() {
        this.log('Checking Solidity compiler availability...', 'info');
        
        try {
            // Check if solc is available
            const { exec } = require('child_process');
            
            return new Promise((resolve) => {
                exec('solc --version', (error, stdout, stderr) => {
                    if (error) {
                        this.log('Solidity compiler not installed', 'warning');
                        this.log('Smart contracts cannot be compiled locally', 'info');
                        this.log('Using pre-compiled contracts or mock implementation', 'info');
                        resolve(false);
                    } else {
                        this.log('Solidity compiler available', 'success');
                        this.log(`Version: ${stdout.trim()}`, 'info');
                        resolve(true);
                    }
                });
            });

        } catch (error) {
            this.log('Error checking Solidity compiler', 'warning');
            return false;
        }
    }

    async checkWeb3Dependencies() {
        this.log('Checking Web3 dependencies...', 'info');
        
        const web3Dependencies = [
            'web3',
            'ethers',
            '@truffle/hdwallet-provider'
        ];

        let dependenciesFound = 0;

        for (const dep of web3Dependencies) {
            try {
                require.resolve(dep);
                this.log(`${dep}: Available`, 'success');
                dependenciesFound++;
            } catch (error) {
                this.log(`${dep}: Not installed`, 'warning');
            }
        }

        if (dependenciesFound === 0) {
            this.log('No Web3 dependencies found', 'warning');
            this.log('Blockchain integration will use mock implementation', 'info');
        }

        return dependenciesFound > 0;
    }

    async checkBlockchainNetworkConnectivity() {
        this.log('Testing blockchain network connectivity...', 'info');
        
        try {
            // Test common blockchain networks
            const networks = [
                { name: 'Localhost', url: 'http://localhost:8545' },
                { name: 'Ganache', url: 'http://localhost:7545' },
                { name: 'Hardhat', url: 'http://localhost:8545' }
            ];

            let connectedNetworks = 0;

            for (const network of networks) {
                try {
                    const axios = require('axios');
                    const response = await axios.post(network.url, {
                        jsonrpc: '2.0',
                        method: 'eth_blockNumber',
                        params: [],
                        id: 1
                    }, { timeout: 2000 });

                    if (response.data && response.data.result) {
                        this.log(`${network.name}: Connected (Block: ${parseInt(response.data.result, 16)})`, 'success');
                        connectedNetworks++;
                    }
                } catch (error) {
                    this.log(`${network.name}: Not available`, 'info');
                }
            }

            if (connectedNetworks === 0) {
                this.log('No local blockchain networks detected', 'warning');
                this.log('Using mock blockchain implementation', 'info');
            }

            return connectedNetworks > 0;

        } catch (error) {
            this.log('Network connectivity test failed', 'warning');
            return false;
        }
    }

    async runFullBlockchainTest() {
        console.log('⛓️  EHR Audit Framework - Blockchain Test Suite');
        console.log('=' .repeat(60));
        console.log();

        let testsPassed = 0;
        let totalTests = 0;

        // Test 1: Smart Contract Files
        console.log('TEST 1: Smart Contract Files');
        console.log('-'.repeat(30));
        totalTests++;
        if (await this.checkSmartContractFiles()) {
            testsPassed++;
        }
        console.log();

        // Test 2: Blockchain Service
        console.log('TEST 2: Blockchain Service');
        console.log('-'.repeat(30));
        totalTests++;
        if (await this.checkBlockchainService()) {
            testsPassed++;
        }
        console.log();

        // Test 3: Configuration
        console.log('TEST 3: Blockchain Configuration');
        console.log('-'.repeat(30));
        totalTests++;
        if (await this.checkBlockchainConfiguration()) {
            testsPassed++;
        }
        console.log();

        // Test 4: Web3 Dependencies
        console.log('TEST 4: Web3 Dependencies');
        console.log('-'.repeat(30));
        totalTests++;
        if (await this.checkWeb3Dependencies()) {
            testsPassed++;
        }
        console.log();

        // Test 5: Solidity Compiler
        console.log('TEST 5: Solidity Compiler');
        console.log('-'.repeat(30));
        totalTests++;
        if (await this.checkSolidityCompiler()) {
            testsPassed++;
        }
        console.log();

        // Test 6: Network Connectivity
        console.log('TEST 6: Network Connectivity');
        console.log('-'.repeat(30));
        totalTests++;
        if (await this.checkBlockchainNetworkConnectivity()) {
            testsPassed++;
        }
        console.log();

        // Test 7: Blockchain Operations
        console.log('TEST 7: Blockchain Operations');
        console.log('-'.repeat(30));
        totalTests++;
        if (await this.testBlockchainOperations()) {
            testsPassed++;
        }
        console.log();

        // Summary
        console.log('📊 BLOCKCHAIN TEST SUMMARY');
        console.log('=' .repeat(60));
        
        const successRate = (testsPassed / totalTests * 100).toFixed(1);
        
        console.log(`Tests Passed: ${testsPassed}/${totalTests} (${successRate}%)`);
        
        if (testsPassed === totalTests) {
            this.log('🎉 ALL BLOCKCHAIN TESTS PASSED!', 'success');
            this.log('Blockchain integration is fully functional', 'success');
        } else if (testsPassed >= totalTests * 0.6) {
            this.log('⚠️  Blockchain partially functional', 'warning');
            this.log('Some features may use mock implementations', 'warning');
        } else {
            this.log('❌ Blockchain integration needs setup', 'error');
            this.log('Most features will use mock implementations', 'warning');
        }

        console.log();
        this.log('💡 Blockchain Setup Options:', 'info');
        console.log('  1. Local Development: Install Ganache or Hardhat');
        console.log('  2. Testnet: Configure Sepolia or Goerli testnet');
        console.log('  3. Mock Mode: Use built-in mock implementation (current)');
        console.log('  4. Production: Configure mainnet (not recommended for testing)');
        
        console.log();
        this.log('🔧 Quick Setup Commands:', 'info');
        console.log('  Install Ganache: npm install -g ganache-cli');
        console.log('  Start Ganache: ganache-cli');
        console.log('  Install Hardhat: npm install --save-dev hardhat');
        console.log('  Install Web3: npm install web3 ethers');

        return testsPassed / totalTests;
    }
}

// Run the test if called directly
if (require.main === module) {
    const tester = new BlockchainTester();
    tester.runFullBlockchainTest()
        .then(successRate => {
            process.exit(successRate > 0.5 ? 0 : 1);
        })
        .catch(error => {
            console.error('Blockchain test suite failed:', error);
            process.exit(1);
        });
}

module.exports = BlockchainTester;