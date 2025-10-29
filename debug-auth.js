const axios = require('axios');

async function debugAuth() {
    console.log('🔍 Debugging Authentication Issue');
    console.log('='.repeat(50));
    
    const baseURL = 'http://localhost:3000';
    
    try {
        // Step 1: Test health endpoint
        console.log('\n1. Testing health endpoint...');
        const healthResponse = await axios.get(`${baseURL}/health`);
        console.log('✅ Health check passed:', healthResponse.status);
        console.log('   Response:', healthResponse.data);
        
        // Step 2: Test auth endpoint exists
        console.log('\n2. Testing auth endpoint availability...');
        try {
            const authTestResponse = await axios.post(`${baseURL}/api/auth/login`, {}, {
                validateStatus: () => true // Accept any status code
            });
            console.log('✅ Auth endpoint exists, status:', authTestResponse.status);
            console.log('   Response:', authTestResponse.data);
        } catch (error) {
            console.log('❌ Auth endpoint error:', error.message);
        }
        
        // Step 3: Test with correct credentials
        console.log('\n3. Testing with admin credentials...');
        const loginData = {
            username: 'admin',
            password: 'secret123'
        };
        
        console.log('   Sending:', JSON.stringify(loginData, null, 2));
        
        try {
            const loginResponse = await axios.post(`${baseURL}/api/auth/login`, loginData, {
                headers: {
                    'Content-Type': 'application/json'
                },
                validateStatus: () => true // Accept any status code
            });
            
            console.log('   Status:', loginResponse.status);
            console.log('   Headers:', loginResponse.headers);
            console.log('   Response:', JSON.stringify(loginResponse.data, null, 2));
            
            if (loginResponse.status === 200 && loginResponse.data.token) {
                console.log('✅ Authentication successful!');
                
                // Step 4: Test protected endpoint
                console.log('\n4. Testing protected endpoint...');
                const protectedResponse = await axios.get(`${baseURL}/api/audit/entries`, {
                    headers: {
                        'Authorization': `Bearer ${loginResponse.data.token}`
                    },
                    validateStatus: () => true
                });
                
                console.log('   Protected endpoint status:', protectedResponse.status);
                console.log('   Protected endpoint response:', protectedResponse.data);
                
            } else {
                console.log('❌ Authentication failed');
            }
            
        } catch (error) {
            console.log('❌ Login request failed:', error.message);
            if (error.response) {
                console.log('   Status:', error.response.status);
                console.log('   Data:', error.response.data);
            }
        }
        
        // Step 5: Test with wrong credentials
        console.log('\n5. Testing with wrong credentials...');
        try {
            const wrongLoginResponse = await axios.post(`${baseURL}/api/auth/login`, {
                username: 'admin',
                password: 'wrongpassword'
            }, {
                validateStatus: () => true
            });
            
            console.log('   Wrong credentials status:', wrongLoginResponse.status);
            console.log('   Wrong credentials response:', wrongLoginResponse.data);
            
        } catch (error) {
            console.log('   Wrong credentials error:', error.message);
        }
        
    } catch (error) {
        console.log('❌ Backend not responding:', error.message);
        console.log('\n💡 Make sure the backend is running:');
        console.log('   npm run dev');
    }
}

debugAuth().catch(console.error);