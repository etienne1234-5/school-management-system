const express = require('express');
const router = express.Router();
const {
  createStudent,
  getAllStudents,
  getStudent,
  updateStudent,
  deleteStudent,
  searchStudents,
  getMyStudentProfile,
} = require('../controllers/studentController');
const { protect, authorize } = require('../middleware/auth');
 
// All routes require authentication
router.use(protect);
 
// Admin routes
router.post('/', authorize('admin'), createStudent);
router.put('/:id', authorize('admin'), updateStudent);
router.delete('/:id', authorize('admin'), deleteStudent);
 
// Admin and Teacher routes
router.get('/', authorize('admin', 'teacher'), getAllStudents);
router.get('/search', authorize('admin', 'teacher'), searchStudents);
 
// Student route — MUST come before '/:id' or Express will match "me" as an :id param
router.get('/me', authorize('student'), getMyStudentProfile);
 
router.get('/:id', authorize('admin', 'teacher'), getStudent);
 
module.exports = router;