#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

console.log('🚀 Starting EHR Audit Framework Development Environment...\n');

// Check if required files exist
const requiredFiles = [
  '.env',
  'package.json',
  'ai-engine/requirements.txt',
  'frontend/package.json'
];

const missingFiles = requiredFiles.filter(file => !fs.existsSync(file));
if (missingFiles.length > 0) {
  console.error('❌ Missing required files:');
  missingFiles.forEach(file => console.error(`   - ${file}`));
  console.error('\nPlease ensure all required files are present before starting.');
  process.exit(1);
}

// Function to spawn a process with colored output
function spawnProcess(name, command, args, options = {}) {
  const colors = {
    'Backend': '\x1b[32m',    // Green
    'Frontend': '\x1b[34m',   // Blue
    'AI Engine': '\x1b[35m',  // Magenta
    'MongoDB': '\x1b[33m',    // Yellow
  };
  
  const color = colors[name] || '\x1b[37m'; // Default white
  const reset = '\x1b[0m';
  
  console.log(`${color}[${name}]${reset} Starting: ${command} ${args.join(' ')}`);
  
  const child = spawn(command, args, {
    stdio: 'pipe',
    shell: true,
    ...options
  });
  
  child.stdout.on('data', (data) => {
    const lines = data.toString().split('\n').filter(line => line.trim());
    lines.forEach(line => {
      console.log(`${color}[${name}]${reset} ${line}`);
    });
  });
  
  child.stderr.on('data', (data) => {
    const lines = data.toString().split('\n').filter(line => line.trim());
    lines.forEach(line => {
      console.log(`${color}[${name}]${reset} ${line}`);
    });
  });
  
  child.on('close', (code) => {
    if (code !== 0) {
      console.log(`${color}[${name}]${reset} Process exited with code ${code}`);
    }
  });
  
  return child;
}

// Start services
const services = [];

// 1. Check MongoDB (skip if mongosh not available)
console.log('📊 Checking MongoDB...');
try {
  const mongoCheck = spawn('mongosh', ['--eval', 'db.runCommand("ping")'], { stdio: 'pipe' });
  mongoCheck.on('close', (code) => {
    if (code !== 0) {
      console.log('⚠️  MongoDB connection check failed. Please ensure MongoDB is running.');
      console.log('   - On Windows: net start MongoDB');
      console.log('   - Or check if MongoDB service is running in Services.msc');
    } else {
      console.log('✅ MongoDB is running');
    }
  });
  mongoCheck.on('error', (error) => {
    console.log('⚠️  MongoDB shell (mongosh) not found in PATH. Skipping MongoDB check.');
    console.log('   MongoDB may still be running. The application will attempt to connect.');
  });
} catch (error) {
  console.log('⚠️  Skipping MongoDB check. The application will attempt to connect.');
}

// 2. Install dependencies if needed
console.log('📦 Installing dependencies...');

// Backend dependencies
if (!fs.existsSync('node_modules')) {
  console.log('Installing backend dependencies...');
  const backendInstall = spawn('npm', ['install'], { stdio: 'inherit' });
  backendInstall.on('close', () => {
    console.log('✅ Backend dependencies installed');
  });
}

// Frontend dependencies
if (!fs.existsSync('frontend/node_modules')) {
  console.log('Installing frontend dependencies...');
  const frontendInstall = spawn('npm', ['install'], { 
    cwd: 'frontend',
    stdio: 'inherit'
  });
  frontendInstall.on('close', () => {
    console.log('✅ Frontend dependencies installed');
  });
}

// AI Engine dependencies
const pythonCheck = spawn('python', ['--version'], { stdio: 'pipe' });
pythonCheck.on('close', (code) => {
  if (code === 0) {
    console.log('✅ Python is available');
    // Check if virtual environment exists
    if (!fs.existsSync('ai-engine/venv')) {
      console.log('Creating Python virtual environment...');
      const venvCreate = spawn('python', ['-m', 'venv', 'venv'], {
        cwd: 'ai-engine',
        stdio: 'inherit'
      });
      venvCreate.on('close', () => {
        console.log('✅ Virtual environment created');
        installPythonDeps();
      });
    } else {
      installPythonDeps();
    }
  } else {
    console.log('⚠️  Python not found. Please install Python 3.8+ to use AI features.');
  }
});

function installPythonDeps() {
  const pipInstall = spawn('pip', ['install', '-r', 'requirements.txt'], {
    cwd: 'ai-engine',
    stdio: 'inherit'
  });
  pipInstall.on('close', () => {
    console.log('✅ Python dependencies installed');
    startServices();
  });
}

function startServices() {
  console.log('\n🎯 Starting all services...\n');
  
  // Start Backend API
  services.push(spawnProcess('Backend', 'npm', ['run', 'dev']));
  
  // Start Frontend
  services.push(spawnProcess('Frontend', 'npm', ['start'], { cwd: 'frontend' }));
  
  // Start AI Engine
  if (fs.existsSync('ai-engine/venv')) {
    const pythonCmd = process.platform === 'win32' ? 'ai-engine\\venv\\Scripts\\python' : 'ai-engine/venv/bin/python';
    services.push(spawnProcess('AI Engine', pythonCmd, ['main.py'], { cwd: 'ai-engine' }));
  } else {
    services.push(spawnProcess('AI Engine', 'python', ['main.py'], { cwd: 'ai-engine' }));
  }
  
  console.log('\n✨ All services started!');
  console.log('📱 Frontend: http://localhost:3001');
  console.log('🔧 Backend API: http://localhost:3000');
  console.log('🤖 AI Engine: http://localhost:8000');
  console.log('\n💡 Press Ctrl+C to stop all services\n');
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down all services...');
  services.forEach(service => {
    if (service && !service.killed) {
      service.kill('SIGTERM');
    }
  });
  
  setTimeout(() => {
    console.log('👋 All services stopped. Goodbye!');
    process.exit(0);
  }, 2000);
});

// Start the process
setTimeout(() => {
  if (fs.existsSync('node_modules') && fs.existsSync('frontend/node_modules')) {
    startServices();
  }
}, 1000);