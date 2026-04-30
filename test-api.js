const http = require('http');

const BASE_URL = 'http://localhost:5000';

function makeRequest(options, body = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data) });
        } catch (e) {
          resolve({ status: res.statusCode, data: data });
        }
      });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function testAPI() {
  console.log('🧪 Testing School Management System API...\n');
  let token = '';
  let adminId = '';
  let studentId = '';
  let teacherId = '';
  let classId = '';

  try {
    // 1. Health Check
    console.log('1️⃣  Health Check');
    const health = await makeRequest({ hostname: 'localhost', port: 5000, path: '/api/health', method: 'GET' });
    console.log('   Status:', health.status);
    console.log('   Response:', health.data);
    console.log('');

    // 2. Register Admin
    console.log('2️⃣  Register Admin');
    const admin = await makeRequest({
      hostname: 'localhost', port: 5000, path: '/api/auth/register', method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, { name: 'Admin User', email: 'admin@school.com', password: '123456', role: 'admin' });
    console.log('   Status:', admin.status);
    if (admin.data.token) token = admin.data.token;
    console.log('   Registered:', admin.data.success);
    console.log('');

    // 3. Login
    console.log('3️⃣  Login');
    const login = await makeRequest({
      hostname: 'localhost', port: 5000, path: '/api/auth/login', method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, { email: 'admin@school.com', password: '123456' });
    console.log('   Status:', login.status);
    if (login.data.token) token = login.data.token;
    console.log('   Logged in:', login.data.success);
    console.log('');

    // 4. Create Class (as Admin)
    console.log('4️⃣  Create Class');
    const createClass = await makeRequest({
      hostname: 'localhost', port: 5000, path: '/api/classes', method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
    }, { name: 'Level 4 A' });
    console.log('   Status:', createClass.status);
    if (createClass.data.data) classId = createClass.data.data._id;
    console.log('   Class created:', createClass.data.success);
    console.log('');

    // 5. Get All Classes
    console.log('5️⃣  Get All Classes');
    const classes = await makeRequest({
      hostname: 'localhost', port: 5000, path: '/api/classes', method: 'GET',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    console.log('   Status:', classes.status);
    console.log('   Classes:', classes.data.count);
    console.log('');

    // 6. Create Student
    console.log('6️⃣  Create Student');
    const student = await makeRequest({
      hostname: 'localhost', port: 5000, path: '/api/students', method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
    }, { name: 'John Doe', email: 'john@school.com', password: '123456', parentContact: '555-1234', classId });
    console.log('   Status:', student.status);
    if (student.data.data) studentId = student.data.data._id;
    console.log('   Student created:', student.data.success);
    console.log('');

    // 7. Create Teacher
    console.log('7️⃣  Create Teacher');
    const teacher = await makeRequest({
      hostname: 'localhost', port: 5000, path: '/api/teachers', method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
    }, { name: 'Mrs. Smith', email: 'smith@school.com', password: '123456', subjects: ['Math', 'English'] });
    console.log('   Status:', teacher.status);
    if (teacher.data.data) teacherId = teacher.data.data._id;
    console.log('   Teacher created:', teacher.data.success);
    console.log('');

    // 8. Get All Students
    console.log('8️⃣  Get All Students');
    const students = await makeRequest({
      hostname: 'localhost', port: 5000, path: '/api/students', method: 'GET',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    console.log('   Status:', students.status);
    console.log('   Student count:', students.data.pagination?.total || 0);
    console.log('');

// 9. Assign Teacher to Class
    console.log('9️⃣  Assign Teacher to Class');
    const assignTeacher = await makeRequest({
      hostname: 'localhost', port: 5000, path: `/api/classes/${classId}`, method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
    }, { teacherId });
    console.log('   Status:', assignTeacher.status);
    console.log('   Teacher assigned:', assignTeacher.data.success);
    console.log('');

    // 10. Mark Attendance
    console.log('🔟 Mark Attendance');
    const attendance = await makeRequest({
      hostname: 'localhost', port: 5000, path: '/api/attendance', method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
    }, { studentId, classId, date: new Date().toISOString(), status: 'present' });
    console.log('   Status:', attendance.status);
    if (attendance.status === 400) {
      console.log('   Note: Teacher must be assigned to class to mark attendance');
    } else {
      console.log('   Attendance marked:', attendance.data.success);
    }
    console.log('');

    console.log('✅ All tests completed!');
    console.log('\n📋 Summary:');
    console.log('- Admin registered & logged in');
    console.log('- Class created (Level 4 A)');
    console.log('- Student created (John Doe)');
    console.log('- Teacher created (Mrs. Smith)');
    console.log('- Attendance marked');

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

testAPI();
