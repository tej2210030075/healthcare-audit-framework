#!/usr/bin/env node

const { spawn, exec } = require('child_process');
const mongoose = require('mongoose');

console.log('🔍 Checking MongoDB status...\n');

// Function to check if MongoDB is running
async function checkMongoDB() {
  try {
    console.log('Attempting to connect to MongoDB...');
    await mongoose.connect('mongodb://localhost:27017/test', {
      serverSelectionTimeoutMS: 5000
    });
    console.log('✅ MongoDB is running and accessible!');
    await mongoose.disconnect();
    return true;
  } catch (error) {
    console.log('❌ MongoDB connection failed:', error.message);
    return false;
  }
}

// Function to check if MongoDB service exists on Windows
function checkWindowsService() {
  return new Promise((resolve) => {
    exec('sc query MongoDB', (error, stdout, stderr) => {
      if (error) {
        console.log('❌ MongoDB service not found');
        resolve(false);
      } else {
        console.log('✅ MongoDB service found');
        console.log(stdout);
        resolve(true);
      }
    });
  });
}

// Function to try starting MongoDB service
function startMongoDBService() {
  return new Promise((resolve) => {
    console.log('🚀 Attempting to start MongoDB service...');
    exec('net start MongoDB', (error, stdout, stderr) => {
      if (error) {
        console.log('❌ Failed to start MongoDB service:', error.message);
        resolve(false);
      } else {
        console.log('✅ MongoDB service started successfully!');
        console.log(stdout);
        resolve(true);
      }
    });
  });
}

// Main function
async function main() {
  // First, check if MongoDB is already running
  const isRunning = await checkMongoDB();
  
  if (isRunning) {
    console.log('\n🎉 MongoDB is ready! You can now start the EHR Audit Framework.');
    process.exit(0);
  }

  // Check if we're on Windows and if MongoDB service exists
  if (process.platform === 'win32') {
    console.log('\n🔍 Checking Windows MongoDB service...');
    const serviceExists = await checkWindowsService();
    
    if (serviceExists) {
      const started = await startMongoDBService();
      if (started) {
        // Wait a moment for service to fully start
        console.log('⏳ Waiting for MongoDB to fully start...');
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        const isNowRunning = await checkMongoDB();
        if (isNowRunning) {
          console.log('\n🎉 MongoDB is now running! You can start the EHR Audit Framework.');
          process.exit(0);
        }
      }
    }
  }

  // If we get here, MongoDB is not running and couldn't be started
  console.log('\n📋 MongoDB Setup Required:');
  console.log('');
  console.log('Option 1 - Install MongoDB Community Server:');
  console.log('  1. Download from: https://www.mongodb.com/try/download/community');
  console.log('  2. Install with default settings');
  console.log('  3. Start the MongoDB service');
  console.log('');
  console.log('Option 2 - Use Docker:');
  console.log('  docker run -d -p 27017:27017 --name mongodb mongo:latest');
  console.log('');
  console.log('Option 3 - Use MongoDB Atlas (Cloud):');
  console.log('  1. Sign up at https://www.mongodb.com/atlas');
  console.log('  2. Create a free cluster');
  console.log('  3. Update MONGODB_URI in .env file');
  console.log('');
  console.log('For detailed instructions, see: install-mongodb-windows.md');
  console.log('');
  console.log('After installing MongoDB, run this script again to verify.');
}

main().catch(console.error);