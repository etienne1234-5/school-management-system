const express = require('express');
const router = express.Router();
const {
  createTeacher,
  getAllTeachers,
  getTeacher,
  updateTeacher,
  deleteTeacher,
  assignClass,
} = require('../controllers/teacherController');
const { protect, authorize } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// Admin routes
router.post('/', authorize('admin'), createTeacher);
router.put('/:id', authorize('admin'), updateTeacher);
router.delete('/:id', authorize('admin'), deleteTeacher);
router.post('/:id/assign-class', authorize('admin'), assignClass);

// Admin routes (read)
router.get('/', authorize('admin'), getAllTeachers);
router.get('/:id', authorize('admin'), getTeacher);

module.exports = router;
