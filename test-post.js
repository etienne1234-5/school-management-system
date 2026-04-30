// Test all POST endpoints
const http = require('http');

function makeRequest(path, method, body) {
  return new Promise((resolve) => {
    const data = body ? JSON.stringify(body) : null;
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(options, (res) => {
      let response = '';
      res.on('data', chunk => response += chunk);
      res.on('end', () => {
        resolve({ path, status: res.statusCode, response: response.substring(0, 100) });
      });
    });

    req.on('error', () => {
      resolve({ path, status: 'error', response: '' });
    });

    if (data) req.write(data);
    req.end();
  });
}

async function runTests() {
  console.log('Testing all POST endpoints...\n');
  
  // Test register
  let result = await makeRequest('/api/auth/register', 'POST', {
    name: 'Test User',
    email: 'test' + Date.now() + '@school.com',
    password: '123456',
    role: 'student'
  });
  console.log(`${result.status} - POST ${result.path}`);
  
  // Test login
  result = await makeRequest('/api/auth/login', 'POST', {
    email: 'admin@school.com',
    password: '123456'
  });
  console.log(`${result.status} - POST ${result.path}`);
  
  // Test create class
  result = await makeRequest('/api/classes', 'POST', { name: 'Class A' });
  console.log(`${result.status} - POST ${result.path}`);
  
  // Test create student
  result = await makeRequest('/api/students', 'POST', { 
    name: 'Student Test',
    email: 'student@test.com',
    password: '123456'
  });
  console.log(`${result.status} - POST ${result.path}`);
  
  // Test create teacher
  result = await makeRequest('/api/teachers', 'POST', {
    name: 'Teacher Test',
    email: 'teacher@test.com', 
    password: '123456',
    subjects: ['Math']
  });
  console.log(`${result.status} - POST ${result.path}`);
  
  // Test create subject
  result = await makeRequest('/api/subjects', 'POST', {
    name: 'Math'
  });
  console.log(`${result.status} - POST ${result.path}`);
  
  // Test mark attendance
  result = await makeRequest('/api/attendance', 'POST', {
    studentId: 'abc123',
    classId: 'def456',
    date: new Date().toISOString(),
    status: 'present'
  });
  console.log(`${result.status} - POST ${result.path}`);
  
  console.log('\n✅ All POST endpoints tested');
}

runTests();
