#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

console.log('🚀 Starting Healthcare Audit Framework (Free Version)');
console.log('================================================');

// Check if .env exists, if not create from example
if (!fs.existsSync('.env')) {
  console.log('📝 Creating .env file from example...');
  fs.copyFileSync('.env.example', '.env');
}

// Create data directory for MongoDB if it doesn't exist
const dataDir = path.join(__dirname, '..', 'data', 'db');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
  console.log('📁 Created MongoDB data directory');
}

const processes = [];

// Function to start a process
function startProcess(name, command, args, cwd = process.cwd()) {
  console.log(`🔄 Starting ${name}...`);
  
  const proc = spawn(command, args, {
    cwd,
    stdio: 'pipe',
    shell: true
  });

  proc.stdout.on('data', (data) => {
    console.log(`[${name}] ${data.toString().trim()}`);
  });

  proc.stderr.on('data', (data) => {
    console.log(`[${name}] ${data.toString().trim()}`);
  });

  proc.on('close', (code) => {
    console.log(`❌ ${name} exited with code ${code}`);
  });

  processes.push({ name, proc });
  return proc;
}

// Start services
async function startServices() {
  try {
    // 1. Start MongoDB (if not running)
    console.log('🗄️  Starting MongoDB...');
    startProcess('MongoDB', 'mongod', ['--dbpath', './data/db']);
    
    // Wait a bit for MongoDB to start
    await new Promise(resolve => setTimeout(resolve, 3000));

    // 2. Setup demo data
    console.log('📊 Setting up demo data...');
    await new Promise((resolve) => {
      const setup = spawn('node', ['scripts/setup-free.js'], { stdio: 'inherit' });
      setup.on('close', resolve);
    });

    // 3. Start backend
    console.log('🖥️  Starting backend server...');
    startProcess('Backend', 'node', ['backend/server.js']);
    
    // Wait for backend to start
    await new Promise(resolve => setTimeout(resolve, 2000));

    // 4. Start AI engine
    console.log('🤖 Starting AI engine...');
    startProcess('AI-Engine', 'python', ['main.py'], path.join(__dirname, '..', 'ai-engine'));
    
    // Wait for AI engine to start
    await new Promise(resolve => setTimeout(resolve, 2000));

    // 5. Start frontend
    console.log('🌐 Starting frontend...');
    startProcess('Frontend', 'npm', ['start'], path.join(__dirname, '..', 'frontend'));

    console.log('\n✅ All services started successfully!');
    console.log('🌐 Dashboard: http://localhost:3001');
    console.log('🔐 Login: admin / admin123');
    console.log('\n📝 Press Ctrl+C to stop all services');

  } catch (error) {
    console.error('❌ Error starting services:', error.message);
    process.exit(1);
  }
}

// Handle shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down all services...');
  processes.forEach(({ name, proc }) => {
    console.log(`⏹️  Stopping ${name}...`);
    proc.kill();
  });
  process.exit(0);
});

// Start everything
startServices();