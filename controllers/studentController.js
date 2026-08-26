const User = require('../models/User');
const Student = require('../models/Student');
const Class = require('../models/Class');
 
// @desc    Create new student
// @route   POST /api/students
// @access  Private (Admin only)
exports.createStudent = async (req, res, next) => {
  try {
    const { name, email, password, parentContact, classId } = req.body;
 
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email already registered',
      });
    }
 
    // Create user
    const user = await User.create({
      name,
      email,
      password,
      role: 'student',
    });
 
    // Create student profile
    const student = await Student.create({
      userId: user._id,
      classId: classId || null,
      parentContact: parentContact || '',
    });
 
    // If classId is provided, add student to class
    if (classId) {
      await Class.findByIdAndUpdate(classId, {
        $addToSet: { students: student._id },
      });
    }
 
    res.status(201).json({
      success: true,
      message: 'Student created successfully',
      student: {
        ...student._doc,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};
 
// @desc    Get current logged-in student's own profile
// @route   GET /api/students/me
// @access  Private (Student only)
// NOTE: this must be registered in students.js BEFORE the '/:id' route,
// otherwise Express will match "me" as the :id param instead.
exports.getMyStudentProfile = async (req, res, next) => {
  try {
    const student = await Student.findOne({ userId: req.user._id })
      .populate('userId', 'name email')
      .populate('classId', 'name');
 
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student profile not found for this account',
      });
    }
 
    res.status(200).json({
      success: true,
      data: student,
    });
  } catch (error) {
    next(error);
  }
};
 
// @desc    Get all students
// @route   GET /api/students
// @access  Private (Admin, Teacher)
exports.getAllStudents = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
 
    // Build query
    let query = Student.find();
 
    // Filter by class
    if (req.query.classId) {
      query = query.find({ classId: req.query.classId });
    }
 
    // Filter by status
    if (req.query.status) {
      query = query.find({ status: req.query.status });
    }
 
    // Search by name
    if (req.query.search) {
      const users = await User.find({
        name: { $regex: req.query.search, $options: 'i' },
        role: 'student',
      }).select('_id');
 
      const userIds = users.map((user) => user._id);
      query = query.find({ userId: { $in: userIds } });
    }
 
    // Get total count
    const total = await Student.countDocuments(
      query.getQuery()
    );
 
    // Execute query with pagination
    const students = await query
      .populate('userId', 'name email')
      .populate('classId', 'name')
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });
 
    res.status(200).json({
      success: true,
      message: 'Students retrieved successfully',
      data: students,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};
 
// @desc    Get single student
// @route   GET /api/students/:id
// @access  Private (Admin, Teacher)
exports.getStudent = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id)
      .populate('userId', 'name email')
      .populate('classId', 'name');
 
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found',
      });
    }
 
    res.status(200).json({
      success: true,
      message: 'Student retrieved successfully',
      data: student,
    });
  } catch (error) {
    next(error);
  }
};
 
// @desc    Update student
// @route   PUT /api/students/:id
// @access  Private (Admin only)
exports.updateStudent = async (req, res, next) => {
  try {
    const { name, parentContact, classId, status } = req.body;
 
    // Find student
    const student = await Student.findById(req.params.id);
 
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found',
      });
    }
 
    // Update student profile
    const updateData = {};
    if (parentContact !== undefined) updateData.parentContact = parentContact;
    if (status) updateData.status = status;
 
    // Handle class change
    if (classId !== undefined) {
      // Remove from old class
      if (student.classId) {
        await Class.findByIdAndUpdate(student.classId, {
          $pull: { students: student._id },
        });
      }
 
      // Add to new class
      if (classId) {
        await Class.findByIdAndUpdate(classId, {
          $addToSet: { students: student._id },
        });
      }
 
      updateData.classId = classId;
    }
 
    const updatedStudent = await Student.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate('userId', 'name email').populate('classId', 'name');
 
    // Update user name if provided
    if (name) {
      await User.findByIdAndUpdate(student.userId, { name });
    }
 
    res.status(200).json({
      success: true,
      message: 'Student updated successfully',
      data: updatedStudent,
    });
  } catch (error) {
    next(error);
  }
};
 
// @desc    Delete student (soft delete)
// @route   DELETE /api/students/:id
// @access  Private (Admin only)
exports.deleteStudent = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);
 
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found',
      });
    }
 
    // Soft delete - mark as inactive
    student.status = 'inactive';
    await student.save();
 
    // Remove from class
    if (student.classId) {
      await Class.findByIdAndUpdate(student.classId, {
        $pull: { students: student._id },
      });
    }
 
    res.status(200).json({
      success: true,
      message: 'Student deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
 
// @desc    Search and filter students
// @route   GET /api/students/search
// @access  Private (Admin, Teacher)
exports.searchStudents = async (req, res, next) => {
  try {
    const { search, classId, status } = req.query;
 
    let query = {};
 
    // Search by name
    if (search) {
      const users = await User.find({
        name: { $regex: search, $options: 'i' },
        role: 'student',
      }).select('_id');
 
      const userIds = users.map((user) => user._id);
      query.userId = { $in: userIds };
    }
 
    // Filter by class
    if (classId) {
      query.classId = classId;
    }
 
    // Filter by status
    if (status) {
      query.status = status;
    }
 
    const students = await Student.find(query)
      .populate('userId', 'name email')
      .populate('classId', 'name')
      .limit(20);
 
    res.status(200).json({
      success: true,
      message: 'Search results',
      data: students,
      count: students.length,
    });
  } catch (error) {
    next(error);
  }
};
 