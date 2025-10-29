#!/usr/bin/env node

const { spawn } = require('child_process');
const fs = require('fs');

console.log('🚀 Starting EHR Audit Framework (Fixed Version)...\n');

// Function to spawn a process with colored output
function spawnProcess(name, command, args, options = {}) {
  const colors = {
    'Backend': '\x1b[32m',    // Green
    'Frontend': '\x1b[34m',   // Blue
    'AI Engine': '\x1b[35m',  // Magenta
  };
  
  const color = colors[name] || '\x1b[37m';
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
  
  return child;
}

const services = [];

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

async function startServices() {
  console.log('🎯 Starting services in sequence...\n');
  
  // Start Backend first
  console.log('1️⃣ Starting Backend API...');
  const backend = spawnProcess('Backend', 'npm', ['run', 'dev']);
  services.push(backend);
  
  // Wait for backend to start
  await new Promise(resolve => setTimeout(resolve, 5000));
  
  // Start Frontend
  console.log('2️⃣ Starting Frontend...');
  const frontend = spawnProcess('Frontend', 'npm', ['start'], { 
    cwd: 'frontend',
    env: { ...process.env, PORT: '3001' }
  });
  services.push(frontend);
  
  console.log('\n✨ Services started!');
  console.log('📱 Frontend: http://localhost:3001');
  console.log('🔧 Backend API: http://localhost:3000');
  console.log('🔍 Health Check: http://localhost:3000/health');
  console.log('\n🔐 Login Credentials:');
  console.log('   Username: admin');
  console.log('   Password: secret123');
  console.log('\n💡 Press Ctrl+C to stop all services\n');
}

// Check dependencies
if (!fs.existsSync('node_modules')) {
  console.log('❌ Backend dependencies missing. Run: npm install');
  process.exit(1);
}

if (!fs.existsSync('frontend/node_modules')) {
  console.log('❌ Frontend dependencies missing. Run: cd frontend && npm install');
  process.exit(1);
}

startServices();