const Web3 = require('web3');
const fs = require('fs');
const path = require('path');
const winston = require('winston');
// Note: For Hyperledger Fabric integration, uncomment the following:
// const { Gateway, Wallets } = require('fabric-network');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'logs/blockchain.log' })
  ]
});

class BlockchainService {
  constructor() {
    this.web3 = null;
    this.contract = null;
    this.account = null;
    this.isInitialized = false;
    
    this.config = {
      rpcUrl: process.env.BLOCKCHAIN_RPC_URL || 'http://localhost:8545',
      contractAddress: process.env.AUDIT_CONTRACT_ADDRESS,
      privateKey: process.env.BLOCKCHAIN_PRIVATE_KEY,
      gasLimit: process.env.GAS_LIMIT || 500000,
      gasPrice: process.env.GAS_PRICE || '20000000000' // 20 gwei
    };
  }

  /**
   * Initialize blockchain connection and contract
   */
  async initialize() {
    try {
      // Initialize Web3
      this.web3 = new Web3(this.config.rpcUrl);
      
      // Set up account from private key
      if (this.config.privateKey) {
        const account = this.web3.eth.accounts.privateKeyToAccount(this.config.privateKey);
        this.web3.eth.accounts.wallet.add(account);
        this.account = account.address;
        this.web3.eth.defaultAccount = this.account;
      }

      // Load contract ABI
      const contractABI = this.loadContractABI();
      
      // Initialize contract instance
      if (this.config.contractAddress && contractABI) {
        this.contract = new this.web3.eth.Contract(contractABI, this.config.contractAddress);
        logger.info('Blockchain service initialized successfully', {
          contractAddress: this.config.contractAddress,
          account: this.account
        });
        this.isInitialized = true;
      } else {
        logger.warn('Contract not initialized - missing address or ABI');
      }

    } catch (error) {
      logger.error('Failed to initialize blockchain service:', error);
      throw error;
    }
  }

  /**
   * Load contract ABI from compiled contract
   */
  loadContractABI() {
    try {
      const abiPath = path.join(__dirname, 'smart-contracts', 'AuditLogger.json');
      if (fs.existsSync(abiPath)) {
        const contractData = JSON.parse(fs.readFileSync(abiPath, 'utf8'));
        return contractData.abi;
      } else {
        // Fallback ABI if compiled contract not available
        return this.getFallbackABI();
      }
    } catch (error) {
      logger.error('Failed to load contract ABI:', error);
      return this.getFallbackABI();
    }
  }

  /**
   * Fallback ABI for the AuditLogger contract
   */
  getFallbackABI() {
    return [
      {
        "inputs": [
          {"internalType": "string", "name": "_userId", "type": "string"},
          {"internalType": "string", "name": "_patientId", "type": "string"},
          {"internalType": "string", "name": "_action", "type": "string"},
          {"internalType": "string", "name": "_resource", "type": "string"},
          {"internalType": "string", "name": "_ipAddress", "type": "string"},
          {"internalType": "string", "name": "_userAgent", "type": "string"},
          {"internalType": "bytes32", "name": "_dataHash", "type": "bytes32"},
          {"internalType": "bool", "name": "_suspicious", "type": "bool"},
          {"internalType": "string", "name": "_aiExplanation", "type": "string"}
        ],
        "name": "logAccess",
        "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
        "stateMutability": "nonpayable",
        "type": "function"
      },
      {
        "inputs": [{"internalType": "uint256", "name": "_id", "type": "uint256"}],
        "name": "getAuditEntry",
        "outputs": [{
          "components": [
            {"internalType": "uint256", "name": "id", "type": "uint256"},
            {"internalType": "string", "name": "userId", "type": "string"},
            {"internalType": "string", "name": "patientId", "type": "string"},
            {"internalType": "string", "name": "action", "type": "string"},
            {"internalType": "string", "name": "resource", "type": "string"},
            {"internalType": "uint256", "name": "timestamp", "type": "uint256"},
            {"internalType": "string", "name": "ipAddress", "type": "string"},
            {"internalType": "string", "name": "userAgent", "type": "string"},
            {"internalType": "bytes32", "name": "dataHash", "type": "bytes32"},
            {"internalType": "bool", "name": "suspicious", "type": "bool"},
            {"internalType": "string", "name": "aiExplanation", "type": "string"}
          ],
          "internalType": "struct AuditLogger.AuditEntry",
          "name": "",
          "type": "tuple"
        }],
        "stateMutability": "view",
        "type": "function"
      },
      {
        "inputs": [],
        "name": "getTotalAudits",
        "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
        "stateMutability": "view",
        "type": "function"
      },
      {
        "anonymous": false,
        "inputs": [
          {"indexed": true, "internalType": "uint256", "name": "id", "type": "uint256"},
          {"indexed": true, "internalType": "string", "name": "userId", "type": "string"},
          {"indexed": true, "internalType": "string", "name": "patientId", "type": "string"},
          {"indexed": false, "internalType": "string", "name": "action", "type": "string"},
          {"indexed": false, "internalType": "uint256", "name": "timestamp", "type": "uint256"},
          {"indexed": false, "internalType": "bool", "name": "suspicious", "type": "bool"}
        ],
        "name": "AuditLogged",
        "type": "event"
      }
    ];
  }

  /**
   * Log audit entry to blockchain
   */
  async logAuditEntry(auditData) {
    if (!this.isInitialized) {
      throw new Error('Blockchain service not initialized');
    }

    try {
      const {
        userId,
        patientId,
        action,
        resource,
        ipAddress,
        userAgent,
        dataHash,
        aiAnalysis
      } = auditData;

      // Convert data hash to bytes32 format
      const dataHashBytes32 = this.web3.utils.padLeft(dataHash, 64);
      
      // Prepare transaction data
      const txData = this.contract.methods.logAccess(
        userId,
        patientId,
        action,
        resource,
        ipAddress,
        userAgent,
        dataHashBytes32,
        aiAnalysis?.isAnomalous || false,
        aiAnalysis?.explanation || ''
      );

      // Estimate gas
      const gasEstimate = await txData.estimateGas({ from: this.account });
      
      // Send transaction
      const tx = await txData.send({
        from: this.account,
        gas: Math.min(gasEstimate * 2, this.config.gasLimit), // Add buffer
        gasPrice: this.config.gasPrice
      });

      logger.info('Audit entry logged to blockchain', {
        txHash: tx.transactionHash,
        blockNumber: tx.blockNumber,
        userId,
        patientId,
        action
      });

      return {
        success: true,
        transactionHash: tx.transactionHash,
        blockNumber: tx.blockNumber,
        gasUsed: tx.gasUsed
      };

    } catch (error) {
      logger.error('Failed to log audit entry to blockchain:', error);
      throw error;
    }
  }

  /**
   * Get audit entry from blockchain
   */
  async getAuditEntry(auditId) {
    if (!this.isInitialized) {
      throw new Error('Blockchain service not initialized');
    }

    try {
      const result = await this.contract.methods.getAuditEntry(auditId).call();
      
      return {
        id: result.id,
        userId: result.userId,
        patientId: result.patientId,
        action: result.action,
        resource: result.resource,
        timestamp: new Date(parseInt(result.timestamp) * 1000),
        ipAddress: result.ipAddress,
        userAgent: result.userAgent,
        dataHash: result.dataHash,
        suspicious: result.suspicious,
        aiExplanation: result.aiExplanation
      };

    } catch (error) {
      logger.error('Failed to get audit entry from blockchain:', error);
      throw error;
    }
  }

  /**
   * Get total number of audit entries on blockchain
   */
  async getTotalAudits() {
    if (!this.isInitialized) {
      throw new Error('Blockchain service not initialized');
    }

    try {
      const total = await this.contract.methods.getTotalAudits().call();
      return parseInt(total);
    } catch (error) {
      logger.error('Failed to get total audits from blockchain:', error);
      throw error;
    }
  }

  /**
   * Listen for blockchain events
   */
  async startEventListener() {
    if (!this.isInitialized) {
      throw new Error('Blockchain service not initialized');
    }

    try {
      // Listen for AuditLogged events
      this.contract.events.AuditLogged({
        fromBlock: 'latest'
      })
      .on('data', (event) => {
        logger.info('New audit entry logged to blockchain', {
          auditId: event.returnValues.id,
          userId: event.returnValues.userId,
          patientId: event.returnValues.patientId,
          action: event.returnValues.action,
          suspicious: event.returnValues.suspicious,
          blockNumber: event.blockNumber,
          transactionHash: event.transactionHash
        });
      })
      .on('error', (error) => {
        logger.error('Blockchain event listener error:', error);
      });

      logger.info('Blockchain event listener started');

    } catch (error) {
      logger.error('Failed to start blockchain event listener:', error);
      throw error;
    }
  }

  /**
   * Verify audit entry integrity
   */
  async verifyAuditIntegrity(auditId, expectedData) {
    try {
      const blockchainData = await this.getAuditEntry(auditId);
      
      // Compare critical fields
      const isValid = (
        blockchainData.userId === expectedData.userId &&
        blockchainData.patientId === expectedData.patientId &&
        blockchainData.action === expectedData.action &&
        blockchainData.resource === expectedData.resource &&
        blockchainData.dataHash === expectedData.dataHash
      );

      return {
        isValid,
        blockchainData,
        expectedData,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      logger.error('Failed to verify audit integrity:', error);
      return {
        isValid: false,
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get blockchain network status
   */
  async getNetworkStatus() {
    try {
      const [blockNumber, gasPrice, accounts] = await Promise.all([
        this.web3.eth.getBlockNumber(),
        this.web3.eth.getGasPrice(),
        this.web3.eth.getAccounts()
      ]);

      return {
        connected: true,
        blockNumber,
        gasPrice,
        accountsCount: accounts.length,
        currentAccount: this.account,
        contractAddress: this.config.contractAddress,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      logger.error('Failed to get network status:', error);
      return {
        connected: false,
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Batch log multiple audit entries (for efficiency)
   */
  async batchLogAuditEntries(auditEntries) {
    if (!this.isInitialized) {
      throw new Error('Blockchain service not initialized');
    }

    const results = [];
    const batchSize = 10; // Process in batches to avoid gas limit issues

    for (let i = 0; i < auditEntries.length; i += batchSize) {
      const batch = auditEntries.slice(i, i + batchSize);
      
      const batchPromises = batch.map(async (auditData) => {
        try {
          const result = await this.logAuditEntry(auditData);
          return { success: true, ...result };
        } catch (error) {
          logger.error('Failed to log audit entry in batch:', error);
          return { success: false, error: error.message };
        }
      });

      const batchResults = await Promise.all(batchPromises);
      results.push(...batchResults);

      // Small delay between batches to avoid overwhelming the network
      if (i + batchSize < auditEntries.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    return results;
  }
}

module.exports = BlockchainService;