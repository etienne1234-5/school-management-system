const http = require('http');

// Helper function to make requests
function makeRequest(path, method, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({ status: res.statusCode, data: data });
      });
    });

    req.on('error', reject);

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function testAllRoutes() {
  console.log('Testing all API routes...\n');
  let token = '';

  try {
    // 1. Health Check
    console.log('1. GET /api/health');
    const health = await makeRequest('/api/health', 'GET');
    console.log('   Status:', health.status);
    console.log('   Response:', health.data.substring(0, 100));
    console.log('');

    // 2. Register
    console.log('2. POST /api/auth/register');
    const register = await makeRequest('/api/auth/register', 'POST', {
      name: 'New User',
      email: 'newuser@test.com',
      password: '123456',
      role: 'student'
    });
    console.log('   Status:', register.status);
    if (register.status === 201) {
      token = JSON.parse(register.data).token;
    }
    console.log('');

    // 3. Login
    console.log('3. POST /api/auth/login');
    const login = await makeRequest('/api/auth/login', 'POST', {
      email: 'admin@school.com',
      password: '123456'
    });
    console.log('   Status:', login.status);
    if (login.status === 200) {
      token = JSON.parse(login.data).token;
      console.log('   Logged in successfully');
    }
    console.log('');

    // 4. Get Classes
    console.log('4. GET /api/classes');
    const classes = await makeRequest('/api/classes', 'GET');
    console.log('   Status:', classes.status);
    console.log('');

    // 5. Get Students
    console.log('5. GET /api/students');
    const students = await makeRequest('/api/students', 'GET');
    console.log('   Status:', students.status);
    console.log('');

    // 6. Get Teachers
    console.log('6. GET /api/teachers');
    const teachers = await makeRequest('/api/teachers', 'GET');
    console.log('   Status:', teachers.status);
    console.log('');

    console.log('✅ All route tests completed!');

    // Display Postman instructions
    console.log('\n📋 Postman Setup:');
    console.log('- Base URL: http://localhost:5000');
    console.log('- Headers: Content-Type: application/json');
    console.log('- For protected routes, add Authorization: Bearer <token>');

  } catch (error) {
    console.error('Error:', error.message);
  }
}

testAllRoutes();
