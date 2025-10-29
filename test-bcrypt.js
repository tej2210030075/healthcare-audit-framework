const bcrypt = require('bcryptjs');

async function testBcrypt() {
    console.log('🔐 Testing bcrypt password hashing');
    console.log('='.repeat(40));
    
    const password = 'secret123';
    const storedHash = '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj6ukx.LrUpm';
    
    console.log('Password:', password);
    console.log('Stored hash:', storedHash);
    
    try {
        const isValid = await bcrypt.compare(password, storedHash);
        console.log('Password match:', isValid);
        
        if (!isValid) {
            console.log('\n🔧 Generating new hash...');
            const newHash = await bcrypt.hash(password, 12);
            console.log('New hash:', newHash);
            
            const testNewHash = await bcrypt.compare(password, newHash);
            console.log('New hash works:', testNewHash);
        }
        
    } catch (error) {
        console.log('❌ Bcrypt error:', error.message);
    }
}

testBcrypt();