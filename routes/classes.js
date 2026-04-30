const express = require('express');
const router = express.Router();
const {
  createClass,
  getAllClasses,
  getClass,
  updateClass,
  deleteClass,
  assignStudents,
  removeStudent,
} = require('../controllers/classController');
const { protect, authorize } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// Admin routes
router.post('/', authorize('admin'), createClass);
router.put('/:id', authorize('admin'), updateClass);
router.delete('/:id', authorize('admin'), deleteClass);
router.post('/:id/students', authorize('admin'), assignStudents);
router.delete('/:id/students/:studentId', authorize('admin'), removeStudent);

// Admin and Teacher routes
router.get('/', authorize('admin', 'teacher'), getAllClasses);
router.get('/:id', authorize('admin', 'teacher'), getClass);

module.exports = router;
