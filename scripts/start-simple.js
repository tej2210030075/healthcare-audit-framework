#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

console.log('🚀 Starting EHR Audit Framework...\n');

// Function to spawn a process with colored output
function spawnProcess(name, command, args, options = {}) {
  const colors = {
    'Backend': '\x1b[32m',    // Green
    'Frontend': '\x1b[34m',   // Blue
    'AI Engine': '\x1b[35m',  // Magenta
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

function startServices() {
  console.log('🎯 Starting all services...\n');
  
  // Start Backend API
  services.push(spawnProcess('Backend', 'npm', ['run', 'dev']));
  
  // Wait a moment before starting frontend
  setTimeout(() => {
    // Start Frontend
    services.push(spawnProcess('Frontend', 'npm', ['start'], { cwd: 'frontend' }));
  }, 2000);
  
  // Start AI Engine (if Python is available)
  setTimeout(() => {
    if (fs.existsSync('ai-engine/main.py')) {
      services.push(spawnProcess('AI Engine', 'python', ['main.py'], { cwd: 'ai-engine' }));
    }
  }, 4000);
  
  console.log('\n✨ Services are starting!');
  console.log('📱 Frontend: http://localhost:3001 (will be available shortly)');
  console.log('🔧 Backend API: http://localhost:3000');
  console.log('🤖 AI Engine: http://localhost:8000 (if Python available)');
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

// Check if dependencies are installed
if (!fs.existsSync('node_modules')) {
  console.log('❌ Backend dependencies not installed. Run: npm install');
  process.exit(1);
}

if (!fs.existsSync('frontend/node_modules')) {
  console.log('❌ Frontend dependencies not installed. Run: cd frontend && npm install');
  process.exit(1);
}

// Start services
startServices();