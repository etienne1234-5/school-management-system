const express = require('express');
const router = express.Router();
const {
  createSubject,
  getAllSubjects,
  getSubject,
  updateSubject,
  deleteSubject,
  getSubjectsByClass,
} = require('../controllers/subjectController');
const { protect, authorize } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// Admin routes
router.post('/', authorize('admin'), createSubject);
router.put('/:id', authorize('admin'), updateSubject);
router.delete('/:id', authorize('admin'), deleteSubject);

// Admin and Teacher routes
router.get('/', authorize('admin', 'teacher'), getAllSubjects);
router.get('/class/:classId', authorize('admin', 'teacher'), getSubjectsByClass);
router.get('/:id', authorize('admin', 'teacher'), getSubject);

module.exports = router;
