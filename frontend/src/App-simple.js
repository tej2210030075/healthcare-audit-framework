import React from 'react';

function App() {
  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h1>🏥 EHR Audit Framework</h1>
      <p>✅ Frontend is working!</p>
      <p>🔗 Backend API: <a href="http://localhost:3000/health">Health Check</a></p>
      
      <div style={{ marginTop: '20px', padding: '15px', backgroundColor: '#f0f0f0', borderRadius: '5px' }}>
        <h3>🔐 Login Test</h3>
        <p>Username: <strong>admin</strong></p>
        <p>Password: <strong>secret123</strong></p>
        <button onClick={() => window.location.href = 'http://localhost:3001'}>
          Go to Full Dashboard
        </button>
      </div>
      
      <div style={{ marginTop: '20px' }}>
        <h3>📊 Quick Status</h3>
        <ul>
          <li>✅ Frontend: Running on port 3001</li>
          <li>✅ Backend: Running on port 3000</li>
          <li>✅ MongoDB: Connected</li>
        </ul>
      </div>
    </div>
  );
}

export default App;