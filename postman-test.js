// Postman Test - Run this to see exact format
const http = require('http');

console.log('Testing POST /api/auth/register in Postman format...\n');

const data = JSON.stringify({
  name: 'Admin User',
  email: 'admin2@school.com',
  password: '123456',
  role: 'admin'
});

const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/auth/register',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
};

const req = http.request(options, (res) => {
  console.log(`Status: ${res.statusCode}`);
  
  let body = '';
  res.on('data', (chunk) => {
    body += chunk;
  });
  
  res.on('end', () => {
    console.log('Response:', body);
    
    // Parse and show token
    try {
      const json = JSON.parse(body);
      if (json.token) {
        console.log('\n✅ SUCCESS! Token received.');
        console.log('Use this token for protected routes:');
        console.log('Authorization: Bearer ' + json.token.substring(0, 50) + '...');
      }
    } catch (e) {
      console.log('Response is not JSON');
    }
  });
});

req.on('error', (e) => {
  console.error(`Problem: ${e.message}`);
});

req.write(data);
req.end();

console.log('Request sent. Waiting for response...');
