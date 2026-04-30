# School Management System — Backend API Specification

## Project Overview
- **Project Name**: School Management System API
- **Type**: RESTful Backend API
- **Core Functionality**: Manages core school operations including students, teachers, classes, grades, and attendance
- **Target Users**: Administrators, Teachers, Students

## Technical Stack
- Runtime: Node.js + Express.js
- Database: MongoDB (Mongoose ODM)
- Authentication: JWT + bcrypt
- Environment: dotenv
- API Testing: Postman

## Data Models

### User
```
{
  _id: ObjectId,
  name: String (required),
  email: String (required, unique),
  password: String (required, hashed),
  role: String (enum: ['admin', 'teacher', 'student']),
  createdAt: Date,
  updatedAt: Date
}
```

### Student
```
{
  _id: ObjectId,
  userId: ObjectId (ref: User),
  classId: ObjectId (ref: Class),
  parentContact: String,
  status: String (enum: ['active', 'inactive']),
  createdAt: Date,
  updatedAt: Date
}
```

### Teacher
```
{
  _id: ObjectId,
  userId: ObjectId (ref: User),
  subjects: [String],
  classId: ObjectId (ref: Class, optional),
  status: String (enum: ['active', 'inactive']),
  createdAt: Date,
  updatedAt: Date
}
```

### Class
```
{
  _id: ObjectId,
  name: String (required, e.g. "Level 4 A"),
  teacherId: ObjectId (ref: Teacher),
  students: [ObjectId] (ref: Student),
  createdAt: Date,
  updatedAt: Date
}
```

### Subject
```
{
  _id: ObjectId,
  name: String (required, e.g. "Math", "English"),
  classId: ObjectId (ref: Class),
  teacherId: ObjectId (ref: Teacher),
  createdAt: Date,
  updatedAt: Date
}
```

### Attendance
```
{
  _id: ObjectId,
  studentId: ObjectId (ref: Student),
  classId: ObjectId (ref: Class),
  date: Date,
  status: String (enum: ['present', 'absent', 'late']),
  markedBy: ObjectId (ref: Teacher),
  createdAt: Date,
  updatedAt: Date
}
```

## API Endpoints

### Module 1: Authentication & User Management

#### POST /api/auth/register
- Register new user (Admin/Teacher/Student)
- Body: { name, email, password, role }
- Response: { message, user, token }

#### POST /api/auth/login
- Login user
- Body: { email, password }
- Response: { message, token, user }

#### POST /api/auth/password-reset
- Request password reset
- Body: { email }
- Response: { message, resetToken }

#### POST /api/auth/password-reset/:token
- Reset password with token
- Body: { newPassword }
- Response: { message }

### Module 2: Student Management

#### POST /api/students
- Create new student (Admin only)
- Body: { name, email, password, parentContact, classId }
- Response: { message, student }

#### GET /api/students
- Get all students (paginated with filters)
- Query: { page, limit, classId, status, search }
- Response: { message, students, pagination }

#### GET /api/students/:id
- Get single student by ID
- Response: { message, student }

#### PUT /api/students/:id
- Update student details
- Body: { name, parentContact, classId, status }
- Response: { message, student }

#### DELETE /api/students/:id
- Soft delete student (mark inactive)
- Response: { message }

### Module 3: Teacher Management

#### POST /api/teachers
- Create new teacher (Admin only)
- Body: { name, email, password, subjects[], classId }
- Response: { message, teacher }

#### GET /api/teachers
- Get all teachers (with subject filters)
- Query: { subjects, status }
- Response: { message, teachers }

#### GET /api/teachers/:id
- Get single teacher
- Response: { message, teacher }

#### PUT /api/teachers/:id
- Update teacher profile & subjects
- Body: { name, subjects, classId, status }
- Response: { message, teacher }

#### DELETE /api/teachers/:id
- Soft delete teacher
- Response: { message }

#### POST /api/teachers/:id/assign-class
- Assign teacher to a class
- Body: { classId }
- Response: { message, teacher }

### Module 4: Class & Subject Management

#### POST /api/classes
- Create new class
- Body: { name, teacherId }
- Response: { message, class }

#### GET /api/classes
- Get all classes
- Response: { message, classes }

#### GET /api/classes/:id
- Get single class
- Response: { message, class }

#### PUT /api/classes/:id
- Update class
- Body: { name, teacherId }
- Response: { message, class }

#### DELETE /api/classes/:id
- Delete class
- Response: { message }

#### POST /api/classes/:id/students
- Assign students to class
- Body: { studentIds[] }
- Response: { message, class }

#### POST /api/subjects
- Create new subject
- Body: { name, classId, teacherId }
- Response: { message, subject }

#### GET /api/subjects
- Get all subjects
- Query: { classId }
- Response: { message, subjects }

#### GET /api/subjects/:id
- Get single subject
- Response: { message, subject }

#### PUT /api/subjects/:id
- Update subject
- Body: { name, classId, teacherId }
- Response: { message, subject }

#### DELETE /api/subjects/:id
- Delete subject
- Response: { message }

### Module 5: Attendance Management

#### POST /api/attendance
- Mark attendance (Teacher only)
- Body: { studentId, classId, date, status }
- Response: { message, attendance }

#### POST /api/attendance/bulk
- Mark multiple attendance (Teacher only)
- Body: { classId, date, records: [{ studentId, status }] }
- Response: { message, attendance }

#### GET /api/attendance
- Get attendance by date
- Query: { date, classId }
- Response: { message, attendance }

#### GET /api/attendance/student/:studentId
- Get student attendance history
- Query: { startDate, endDate }
- Response: { message, attendance }

#### GET /api/attendance/summary
- Get attendance summary
- Query: { studentId, classId }
- Response: { message, summary }

## Middleware

### Auth Middleware
- Verify JWT token
- Attach user to request object
- Check role permissions

### Error Handling
- Global error handling middleware
- 404 for route not found
- Error response format: { message, error }

## Role-Based Access Control

### Admin Routes
- All routes accessible
- Create/Update/Delete all entities

### Teacher Routes
- Read students, teachers, classes, subjects
- Mark attendance
- Update assigned class

### Student Routes
- Read own profile
- Read own attendance

## Acceptance Criteria

1. Users can register and login with JWT authentication
2. Role-based access correctly restricts routes
3. All CRUD operations work for students, teachers, classes, subjects
4. Attendance can be marked and retrieved by date/student
5. Pagination works for list endpoints
6. Soft delete works (status marked as inactive)
7. Error handling returns proper HTTP status codes
8. ENV configuration works with dotenv
