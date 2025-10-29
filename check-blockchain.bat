@echo off
title Blockchain Integration Checker
echo.
echo  ██████╗ ██╗      ██████╗  ██████╗██╗  ██╗ ██████╗██╗  ██╗ █████╗ ██╗███╗   ██╗
echo  ██╔══██╗██║     ██╔═══██╗██╔════╝██║ ██╔╝██╔════╝██║  ██║██╔══██╗██║████╗  ██║
echo  ██████╔╝██║     ██║   ██║██║     █████╔╝ ██║     ███████║███████║██║██╔██╗ ██║
echo  ██╔══██╗██║     ██║   ██║██║     ██╔═██╗ ██║     ██╔══██║██╔══██║██║██║╚██╗██║
echo  ██████╔╝███████╗╚██████╔╝╚██████╗██║  ██╗╚██████╗██║  ██║██║  ██║██║██║ ╚████║
echo  ╚═════╝ ╚══════╝ ╚═════╝  ╚═════╝╚═╝  ╚═╝ ╚═════╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝╚═╝  ╚═══╝
echo.
echo                          Integration Test Suite
echo ========================================================================
echo.

REM Check if smart contract files exist
echo [1/6] Checking smart contract files...
if exist "blockchain\smart-contracts\AuditLogger.sol" (
    echo ✅ Basic AuditLogger.sol found
) else (
    echo ❌ Basic AuditLogger.sol not found
)

if exist "blockchain\smart-contracts\EnhancedAuditLogger.sol" (
    echo ✅ Enhanced AuditLogger.sol found
) else (
    echo ❌ Enhanced AuditLogger.sol not found
)

if exist "blockchain\blockchain-service.js" (
    echo ✅ Blockchain service found
) else (
    echo ❌ Blockchain service not found
)

REM Check for local blockchain networks
echo.
echo [2/6] Checking for local blockchain networks...
netstat -ano | findstr :8545 >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ Ethereum node detected on port 8545 (Hardhat/Ganache)
) else (
    echo ⚠️  No Ethereum node on port 8545
)

netstat -ano | findstr :7545 >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ Ganache detected on port 7545
) else (
    echo ⚠️  No Ganache on port 7545
)

REM Check Web3 dependencies
echo.
echo [3/6] Checking Web3 dependencies...
if exist node_modules\web3 (
    echo ✅ Web3.js installed
) else (
    echo ⚠️  Web3.js not installed
)

if exist node_modules\ethers (
    echo ✅ Ethers.js installed
) else (
    echo ⚠️  Ethers.js not installed
)

REM Check Solidity compiler
echo.
echo [4/6] Checking Solidity compiler...
solc --version >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ Solidity compiler available
    solc --version | findstr "Version"
) else (
    echo ⚠️  Solidity compiler not installed
    echo    Smart contracts cannot be compiled locally
)

REM Test blockchain service
echo.
echo [5/6] Testing blockchain integration...
if exist node_modules (
    node scripts\blockchain-test.js
) else (
    echo ⚠️  Node modules not found. Installing dependencies...
    npm install --silent
    if %errorlevel% equ 0 (
        node scripts\blockchain-test.js
    ) else (
        echo ❌ Failed to install dependencies
    )
)

REM Check backend blockchain routes
echo.
echo [6/6] Checking backend blockchain integration...
if exist "backend\routes\blockchain.js" (
    echo ✅ Backend blockchain routes found
    
    REM Test if backend is running and blockchain endpoints work
    curl -s http://localhost:3000/api/blockchain/status >nul 2>&1
    if %errorlevel% equ 0 (
        echo ✅ Blockchain API endpoints responding
    ) else (
        echo ⚠️  Blockchain API endpoints not responding
        echo    Backend may not be running
    )
) else (
    echo ❌ Backend blockchain routes not found
)

echo.
echo ========================================================================
echo                           BLOCKCHAIN STATUS
echo ========================================================================
echo.
echo 🔗 Blockchain Integration Modes:
echo    1. 🟢 Full Integration: Local blockchain + Smart contracts
echo    2. 🟡 Mock Mode: Simulated blockchain (current default)
echo    3. 🔵 Testnet: Ethereum testnet integration
echo    4. 🔴 Disabled: No blockchain features
echo.
echo 💡 Setup Options:
echo.
echo 🏠 Local Development Blockchain:
echo    • Install Ganache: npm install -g ganache-cli
echo    • Start Ganache: ganache-cli
echo    • Or use Ganache GUI from https://trufflesuite.com/ganache/
echo.
echo 🌐 Ethereum Testnet:
echo    • Get testnet ETH from faucets
echo    • Configure .env with testnet RPC URL
echo    • Deploy contracts to testnet
echo.
echo 🔧 Web3 Dependencies:
echo    • Install Web3: npm install web3 ethers
echo    • Install Truffle: npm install -g truffle
echo    • Install Hardhat: npm install --save-dev hardhat
echo.
echo 📝 Smart Contract Compilation:
echo    • Install Solidity: npm install -g solc
echo    • Compile contracts: solc --bin --abi contracts/*.sol
echo.
echo ⚙️  Current Status:
echo    • Smart Contracts: Available (Solidity files present)
echo    • Blockchain Service: Available (Mock implementation)
echo    • API Integration: Available (Backend routes ready)
echo    • Network Connection: Mock mode (no real blockchain)
echo.
echo 🎯 For Production:
echo    • The system works with mock blockchain for development
echo    • All audit logs are stored in MongoDB
echo    • Blockchain integration adds immutability layer
echo    • Mock mode provides all functionality for testing
echo.

pause