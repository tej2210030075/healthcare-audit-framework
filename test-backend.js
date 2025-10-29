const axios = require('axios');

async function testBackendRoutes() {
  console.log('🧪 Testing Backend Routes...\n');
  
  const baseURL = 'http://localhost:3000';
  
  // Test 1: Health check
  try {
    console.log('1️⃣ Testing health endpoint...');
    const health = await axios.get(`${baseURL}/health`);
    console.log('✅ Health check:', health.data);
  } catch (error) {
    console.log('❌ Health check failed:', error.message);
  }
  
  // Test 2: Auth login endpoint
  try {
    console.log('\n2️⃣ Testing auth login endpoint...');
    const loginTest = await axios.post(`${baseURL}/api/auth/login`, {
      username: 'admin',
      password: 'secret123'
    });
    console.log('✅ Auth login test:', loginTest.data);
  } catch (error) {
    console.log('❌ Auth login failed:', error.response?.status, error.response?.data || error.message);
  }
  
  // Test 3: Check if auth routes are mounted
  try {
    console.log('\n3️⃣ Testing auth routes availability...');
    const authTest = await axios.get(`${baseURL}/api/auth/me`);
    console.log('✅ Auth routes available');
  } catch (error) {
    if (error.response?.status === 401) {
      console.log('✅ Auth routes available (401 expected without token)');
    } else {
      console.log('❌ Auth routes not found:', error.response?.status, error.message);
    }
  }
}

testBackendRoutes().catch(console.error);