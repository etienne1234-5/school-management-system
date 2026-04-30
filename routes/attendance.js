const express = require('express');
const router = express.Router();
const {
  markAttendance,
  markBulkAttendance,
  getAttendanceByDate,
  getStudentAttendance,
  getAttendanceSummary,
  getAttendanceByClass,
} = require('../controllers/attendanceController');
const { protect, authorize } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// Teacher routes (mark attendance)
router.post('/', authorize('admin', 'teacher'), markAttendance);
router.post('/bulk', authorize('admin', 'teacher'), markBulkAttendance);

// Admin and Teacher routes
router.get('/', authorize('admin', 'teacher'), getAttendanceByDate);
router.get('/summary', authorize('admin', 'teacher'), getAttendanceSummary);
router.get('/class/:classId', authorize('admin', 'teacher'), getAttendanceByClass);

// Student can view own attendance, Admin/Teacher can view any
router.get('/student/:studentId', authorize('admin', 'teacher', 'student'), getStudentAttendance);

module.exports = router;
