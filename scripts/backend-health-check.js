#!/usr/bin/env node

const axios = require('axios');
const mongoose = require('mongoose');

const baseURL = 'http://localhost:3000';

console.log('🏥 EHR Audit Framework - Backend Health Check\n');
console.log('=' .repeat(50));

async function checkBackendHealth() {
  let allGood = true;
  
  // 1. Basic Health Check
  console.log('\n1️⃣ Basic Health Check');
  console.log('-'.repeat(25));
  try {
    const health = await axios.get(`${baseURL}/health`, { timeout: 5000 });
    console.log('✅ Server Status:', health.data.status);
    console.log('✅ Version:', health.data.version);
    console.log('✅ Timestamp:', health.data.timestamp);
  } catch (error) {
    console.log('❌ Server not responding:', error.message);
    allGood = false;
  }

  // 2. Database Connection
  console.log('\n2️⃣ Database Connection');
  console.log('-'.repeat(25));
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ehr-audit', {
      serverSelectionTimeoutMS: 5000
    });
    console.log('✅ MongoDB connected successfully');
    console.log('✅ Database name:', mongoose.connection.name);
    await mongoose.disconnect();
  } catch (error) {
    console.log('❌ MongoDB connection failed:', error.message);
    allGood = false;
  }

  // 3. Authentication Routes
  console.log('\n3️⃣ Authentication System');
  console.log('-'.repeat(25));
  try {
    // Test login endpoint
    const loginResponse = await axios.post(`${baseURL}/api/auth/login`, {
      username: 'admin',
      password: 'secret123'
    });
    console.log('✅ Login endpoint working');
    console.log('✅ JWT token generated:', loginResponse.data.token ? 'Yes' : 'No');
    console.log('✅ User data returned:', loginResponse.data.user ? 'Yes' : 'No');
    
    // Test protected route with token
    const token = loginResponse.data.token;
    const meResponse = await axios.get(`${baseURL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('✅ Protected routes working');
    console.log('✅ User verification:', meResponse.data.data.username);
    
  } catch (error) {
    console.log('❌ Authentication failed:', error.response?.data?.message || error.message);
    allGood = false;
  }

  // 4. API Routes
  console.log('\n4️⃣ API Routes');
  console.log('-'.repeat(25));
  
  // Get a token first for protected routes
  let token = null;
  try {
    const loginResponse = await axios.post(`${baseURL}/api/auth/login`, {
      username: 'admin',
      password: 'secret123'
    });
    token = loginResponse.data.token;
  } catch (error) {
    console.log('⚠️  Cannot test protected routes without token');
  }

  const routes = [
    { name: 'Audit Stats', url: '/api/audit/stats', protected: true },
    { name: 'AI Metrics', url: '/api/ai/metrics', protected: true },
    { name: 'Blockchain Status', url: '/api/blockchain/status', protected: true },
    { name: 'Dashboard Overview', url: '/api/dashboard/overview', protected: true }
  ];

  for (const route of routes) {
    try {
      const headers = route.protected && token ? { Authorization: `Bearer ${token}` } : {};
      const response = await axios.get(`${baseURL}${route.url}`, { headers, timeout: 5000 });
      console.log(`✅ ${route.name}: Working`);
    } catch (error) {
      if (error.response?.status === 401) {
        console.log(`⚠️  ${route.name}: Protected (needs auth) - Normal`);
      } else if (error.response?.status === 503) {
        console.log(`⚠️  ${route.name}: Service unavailable (AI/Blockchain not running) - Normal`);
      } else {
        console.log(`❌ ${route.name}: Error -`, error.response?.status || error.message);
        allGood = false;
      }
    }
  }

  // 5. CORS Configuration
  console.log('\n5️⃣ CORS Configuration');
  console.log('-'.repeat(25));
  try {
    const corsTest = await axios.options(`${baseURL}/api/auth/login`, {
      headers: {
        'Origin': 'http://localhost:3001',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Content-Type'
      }
    });
    console.log('✅ CORS configured for frontend');
  } catch (error) {
    if (error.response?.status === 404) {
      console.log('⚠️  CORS: OPTIONS method not explicitly handled (may still work)');
    } else {
      console.log('❌ CORS configuration issue:', error.message);
    }
  }

  // 6. Environment Configuration
  console.log('\n6️⃣ Environment Configuration');
  console.log('-'.repeat(25));
  console.log('✅ NODE_ENV:', process.env.NODE_ENV || 'not set');
  console.log('✅ PORT:', process.env.PORT || '3000 (default)');
  console.log('✅ MONGODB_URI:', process.env.MONGODB_URI ? 'configured' : 'using default');
  console.log('✅ JWT_SECRET:', process.env.JWT_SECRET ? 'configured' : 'using default');
  console.log('✅ AI_ENGINE_URL:', process.env.AI_ENGINE_URL || 'http://localhost:8000 (default)');

  // 7. Security Headers
  console.log('\n7️⃣ Security Headers');
  console.log('-'.repeat(25));
  try {
    const securityTest = await axios.get(`${baseURL}/health`);
    const headers = securityTest.headers;
    console.log('✅ Helmet security headers:', headers['x-frame-options'] ? 'enabled' : 'not detected');
    console.log('✅ CORS headers:', headers['access-control-allow-origin'] ? 'configured' : 'not detected');
  } catch (error) {
    console.log('⚠️  Could not check security headers');
  }

  // Final Summary
  console.log('\n' + '='.repeat(50));
  console.log('📊 BACKEND HEALTH SUMMARY');
  console.log('='.repeat(50));
  
  if (allGood) {
    console.log('🎉 ALL SYSTEMS OPERATIONAL!');
    console.log('✅ Backend is fully functional and ready for use');
    console.log('🔗 Frontend can connect at: http://localhost:3001');
    console.log('🔐 Login credentials: admin / secret123');
  } else {
    console.log('⚠️  SOME ISSUES DETECTED');
    console.log('🔧 Check the errors above and fix them');
    console.log('💡 Most issues are related to missing services (AI/Blockchain)');
  }
  
  console.log('\n📋 Quick Test URLs:');
  console.log('   Health: http://localhost:3000/health');
  console.log('   Login Test: Use browser console on frontend');
  console.log('   API Docs: http://localhost:3000/api-docs (if enabled)');
}

// Load environment variables
require('dotenv').config();

// Run the health check
checkBackendHealth().catch(error => {
  console.error('\n💥 Health check failed:', error.message);
  process.exit(1);
});