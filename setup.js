#!/usr/bin/env node

const { spawn, execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Setting up EHR Audit Framework...\n');

// Function to run command and wait for completion
function runCommand(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    console.log(`Running: ${command} ${args.join(' ')}`);
    const child = spawn(command, args, { 
      stdio: 'inherit', 
      shell: true,
      ...options 
    });
    
    child.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Command failed with exit code ${code}`));
      }
    });
  });
}

async function setup() {
  try {
    // Step 1: Install backend dependencies
    console.log('\n📦 Installing backend dependencies...');
    await runCommand('npm', ['install']);
    console.log('✅ Backend dependencies installed');

    // Step 2: Install frontend dependencies
    console.log('\n📦 Installing frontend dependencies...');
    await runCommand('npm', ['install'], { cwd: 'frontend' });
    console.log('✅ Frontend dependencies installed');

    // Step 3: Check Python and install AI engine dependencies
    console.log('\n🐍 Setting up AI engine...');
    try {
      execSync('python --version', { stdio: 'pipe' });
      console.log('✅ Python found');
      
      // Create virtual environment if it doesn't exist
      if (!fs.existsSync('ai-engine/venv')) {
        console.log('Creating Python virtual environment...');
        await runCommand('python', ['-m', 'venv', 'venv'], { cwd: 'ai-engine' });
        console.log('✅ Virtual environment created');
      }
      
      // Install Python dependencies
      const pipCommand = process.platform === 'win32' ? 
        'ai-engine\\venv\\Scripts\\pip' : 'ai-engine/venv/bin/pip';
      
      if (fs.existsSync(pipCommand) || fs.existsSync(pipCommand + '.exe')) {
        await runCommand(pipCommand, ['install', '-r', 'requirements.txt'], { cwd: 'ai-engine' });
      } else {
        // Fallback to system pip
        await runCommand('pip', ['install', '-r', 'requirements.txt'], { cwd: 'ai-engine' });
      }
      console.log('✅ AI engine dependencies installed');
      
    } catch (error) {
      console.log('⚠️  Python not found. AI features will be disabled.');
      console.log('   Install Python 3.8+ to enable AI functionality.');
    }

    // Step 4: Create .env file if it doesn't exist
    if (!fs.existsSync('.env')) {
      console.log('\n📝 Creating .env file...');
      fs.copyFileSync('.env.example', '.env');
      console.log('✅ .env file created from .env.example');
      console.log('   Please edit .env file with your configuration');
    }

    // Step 5: Create logs directory
    if (!fs.existsSync('logs')) {
      fs.mkdirSync('logs');
      console.log('✅ Logs directory created');
    }

    console.log('\n🎉 Setup completed successfully!');
    console.log('\nNext steps:');
    console.log('1. Edit .env file with your configuration');
    console.log('2. Start MongoDB: mongod');
    console.log('3. Start the application: npm run dev');
    console.log('\nFor development with all services:');
    console.log('   node scripts/start-dev.js');

  } catch (error) {
    console.error('\n❌ Setup failed:', error.message);
    console.error('\nTry running the commands manually:');
    console.error('1. npm install');
    console.error('2. cd frontend && npm install');
    console.error('3. cd ai-engine && pip install -r requirements.txt');
    process.exit(1);
  }
}

setup();