const Subject = require('../models/Subject');
const Class = require('../models/Class');
const Teacher = require('../models/Teacher');
const Student = require('../models/Student');
 
// @desc    Create new subject
// @route   POST /api/subjects
// @access  Private (Admin only)
exports.createSubject = async (req, res, next) => {
  try {
    const { name, classId, teacherId } = req.body;
 
    if (!name || !classId) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name and classId',
      });
    }
 
    // Check if class exists
    const classItem = await Class.findById(classId);
    if (!classItem) {
      return res.status(404).json({
        success: false,
        message: 'Class not found',
      });
    }
 
    // Check if subject already exists for this class
    const existingSubject = await Subject.findOne({ name, classId });
    if (existingSubject) {
      return res.status(400).json({
        success: false,
        message: 'Subject with this name already exists for this class',
      });
    }
 
    const subjectData = { name, classId };
 
    // Assign teacher if provided
    if (teacherId) {
      const teacher = await Teacher.findById(teacherId);
      if (!teacher) {
        return res.status(404).json({
          success: false,
          message: 'Teacher not found',
        });
      }
      subjectData.teacherId = teacherId;
    }
 
    const newSubject = await Subject.create(subjectData);
 
    const populatedSubject = await Subject.findById(newSubject._id)
      .populate('classId', 'name')
      .populate('teacherId', 'userId subjects');
 
    if (populatedSubject.teacherId) {
      await populatedSubject.teacherId.populate('userId', 'name email');
    }
 
    res.status(201).json({
      success: true,
      message: 'Subject created successfully',
      data: populatedSubject,
    });
  } catch (error) {
    next(error);
  }
};
 
// @desc    Get all subjects
// @route   GET /api/subjects
// @access  Private (Admin, Teacher)
exports.getAllSubjects = async (req, res, next) => {
  try {
    const { classId } = req.query;
 
    let query = Subject.find();
 
    if (classId) {
      query = query.find({ classId });
    }
 
    const subjects = await query
      .populate('classId', 'name')
      .populate('teacherId', 'userId subjects')
      .sort({ name: 1 });
 
    // Populate teacher user info
    for (let subject of subjects) {
      if (subject.teacherId) {
        await subject.teacherId.populate('userId', 'name email');
      }
    }
 
    res.status(200).json({
      success: true,
      message: 'Subjects retrieved successfully',
      data: subjects,
      count: subjects.length,
    });
  } catch (error) {
    next(error);
  }
};
 
// @desc    Get subjects for the logged-in student's own class
// @route   GET /api/subjects/me
// @access  Private (Student only)
// NOTE: must be registered in subjects.js BEFORE '/:id' or Express
// will try to match "me" as the :id param.
exports.getMySubjects = async (req, res, next) => {
  try {
    const student = await Student.findOne({ userId: req.user._id });
 
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student profile not found for this account',
      });
    }
 
    if (!student.classId) {
      return res.status(200).json({
        success: true,
        message: 'No class assigned yet',
        data: [],
        count: 0,
      });
    }
 
    const subjects = await Subject.find({ classId: student.classId })
      .populate('teacherId', 'userId')
      .sort({ name: 1 });
 
    for (let subject of subjects) {
      if (subject.teacherId) {
        await subject.teacherId.populate('userId', 'name email');
      }
    }
 
    res.status(200).json({
      success: true,
      message: 'Subjects retrieved successfully',
      data: subjects,
      count: subjects.length,
    });
  } catch (error) {
    next(error);
  }
};
 
// @desc    Get single subject
// @route   GET /api/subjects/:id
// @access  Private (Admin, Teacher)
exports.getSubject = async (req, res, next) => {
  try {
    const subject = await Subject.findById(req.params.id)
      .populate('classId', 'name')
      .populate('teacherId', 'userId subjects');
 
    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found',
      });
    }
 
    if (subject.teacherId) {
      await subject.teacherId.populate('userId', 'name email');
    }
 
    res.status(200).json({
      success: true,
      message: 'Subject retrieved successfully',
      data: subject,
    });
  } catch (error) {
    next(error);
  }
};
 
// @desc    Update subject
// @route   PUT /api/subjects/:id
// @access  Private (Admin only)
exports.updateSubject = async (req, res, next) => {
  try {
    const { name, classId, teacherId } = req.body;
 
    const subject = await Subject.findById(req.params.id);
 
    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found',
      });
    }
 
    const updateData = {};
    if (name) updateData.name = name;
    if (classId) {
      // Verify class exists
      const classItem = await Class.findById(classId);
      if (!classItem) {
        return res.status(404).json({
          success: false,
          message: 'Class not found',
        });
      }
      updateData.classId = classId;
    }
 
    // Handle teacher change
    if (teacherId !== undefined) {
      if (teacherId) {
        const teacher = await Teacher.findById(teacherId);
        if (!teacher) {
          return res.status(404).json({
            success: false,
            message: 'Teacher not found',
          });
        }
      }
      updateData.teacherId = teacherId || null;
    }
 
    const updatedSubject = await Subject.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    )
      .populate('classId', 'name')
      .populate('teacherId', 'userId subjects');
 
    if (updatedSubject.teacherId) {
      await updatedSubject.teacherId.populate('userId', 'name email');
    }
 
    res.status(200).json({
      success: true,
      message: 'Subject updated successfully',
      data: updatedSubject,
    });
  } catch (error) {
    next(error);
  }
};
 
// @desc    Delete subject
// @route   DELETE /api/subjects/:id
// @access  Private (Admin only)
exports.deleteSubject = async (req, res, next) => {
  try {
    const subject = await Subject.findById(req.params.id);
 
    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found',
      });
    }
 
    await Subject.findByIdAndDelete(req.params.id);
 
    res.status(200).json({
      success: true,
      message: 'Subject deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
 
// @desc    Get subjects by class
// @route   GET /api/subjects/class/:classId
// @access  Private (Admin, Teacher)
exports.getSubjectsByClass = async (req, res, next) => {
  try {
    const { classId } = req.params;
 
    const subjects = await Subject.find({ classId })
      .populate('teacherId', 'userId')
      .sort({ name: 1 });
 
    // Populate teacher user info
    for (let subject of subjects) {
      if (subject.teacherId) {
        await subject.teacherId.populate('userId', 'name email');
      }
    }
 
    res.status(200).json({
      success: true,
      message: 'Subjects retrieved successfully',
      data: subjects,
      count: subjects.length,
    });
  } catch (error) {
    next(error);
  }
};
 