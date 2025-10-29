#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🔒 Running Safety Check for GitHub Upload');
console.log('=====================================');

const sensitivePatterns = [
  /password\s*[:=]\s*['"]\w+['"]/i,
  /api[_-]?key\s*[:=]\s*['"]\w+['"]/i,
  /secret\s*[:=]\s*['"]\w+['"]/i,
  /token\s*[:=]\s*['"]\w+['"]/i,
  /mongodb:\/\/\w+:\w+@/i,
  /postgres:\/\/\w+:\w+@/i,
  /mysql:\/\/\w+:\w+@/i,
  /\b\d{3}-\d{2}-\d{4}\b/, // SSN pattern
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/, // Real email pattern
  /\b(?:\d{1,3}\.){3}\d{1,3}\b/, // IP addresses (except localhost)
  /0x[a-fA-F0-9]{40}/, // Ethereum addresses
  /sk_live_\w+/, // Stripe live keys
  /pk_live_\w+/, // Stripe live keys
];

const excludeFiles = [
  '.git',
  'node_modules',
  '.env',
  'logs',
  'data',
  'backup',
  'scripts/safety-check.js'
];

const excludeExtensions = [
  '.log',
  '.tmp',
  '.cache',
  '.db',
  '.sqlite',
  '.sqlite3'
];

let issuesFound = 0;
let filesChecked = 0;

function checkFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    filesChecked++;
    
    sensitivePatterns.forEach((pattern, index) => {
      const matches = content.match(pattern);
      if (matches) {
        // Skip demo/example patterns
        const match = matches[0].toLowerCase();
        if (match.includes('demo') || 
            match.includes('example') || 
            match.includes('localhost') || 
            match.includes('127.0.0.1') ||
            match.includes('test') ||
            match.includes('sample')) {
          return; // Skip demo data
        }
        
        console.log(`⚠️  POTENTIAL ISSUE in ${filePath}:`);
        console.log(`   Pattern ${index + 1}: ${matches[0]}`);
        issuesFound++;
      }
    });
    
  } catch (error) {
    // Skip binary files or files that can't be read
  }
}

function scanDirectory(dir) {
  const items = fs.readdirSync(dir);
  
  items.forEach(item => {
    const fullPath = path.join(dir, item);
    const stat = fs.statSync(fullPath);
    
    // Skip excluded files/directories
    if (excludeFiles.some(exclude => fullPath.includes(exclude))) {
      return;
    }
    
    if (stat.isDirectory()) {
      scanDirectory(fullPath);
    } else {
      // Skip excluded extensions
      const ext = path.extname(item);
      if (excludeExtensions.includes(ext)) {
        return;
      }
      
      checkFile(fullPath);
    }
  });
}

// Run the safety check
console.log('🔍 Scanning files for sensitive data...\n');

try {
  scanDirectory('.');
  
  console.log('\n📊 Safety Check Results:');
  console.log(`   Files checked: ${filesChecked}`);
  console.log(`   Issues found: ${issuesFound}`);
  
  if (issuesFound === 0) {
    console.log('\n✅ SAFETY CHECK PASSED!');
    console.log('   No sensitive data detected');
    console.log('   Safe to upload to GitHub');
  } else {
    console.log('\n❌ SAFETY CHECK FAILED!');
    console.log('   Please review and fix the issues above');
    console.log('   DO NOT upload to GitHub until resolved');
  }
  
  console.log('\n📋 Additional Checklist:');
  console.log('   □ .env file is not included (should be in .gitignore)');
  console.log('   □ Only .env.example with demo values exists');
  console.log('   □ All patient data is synthetic/anonymized');
  console.log('   □ No real API keys or passwords');
  console.log('   □ Security disclaimers are prominent');
  console.log('   □ MIT license is included');
  
} catch (error) {
  console.error('❌ Error during safety check:', error.message);
  process.exit(1);
}

process.exit(issuesFound > 0 ? 1 : 0);