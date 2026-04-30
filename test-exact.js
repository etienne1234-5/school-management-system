// Test different URL formats
const http = require('http');

const endpoints = [
  '/api/auth/register',
  '/api/auth/register/',  // with trailing slash
  '/API/auth/register', // uppercase
  '/auth/register',   // missing /api
  '/api/auth/login',
  '/api/classes',
  '/api/students',
  '/api/teachers',
  '/api/subjects',
  '/api/attendance',
  '/api/health'
];

function testEndpoint(path) {
  return new Promise((resolve) => {
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: path,
      method: 'GET',
      headers: {}
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({ path, status: res.statusCode, data: data.substring(0, 80) });
      });
    });

    req.on('error', () => {
      resolve({ path, status: 'error', data: '' });
    });

    req.end();
  });
}

async function runTests() {
  console.log('Testing all endpoints...\n');
  
  for (const path of endpoints) {
    const result = await testEndpoint(path);
    console.log(`${result.status} - ${result.path}`);
  }
  
  console.log('\n✅ All endpoints tested');
}

runTests();
