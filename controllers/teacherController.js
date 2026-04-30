const User = require('../models/User');
const Teacher = require('../models/Teacher');
const Class = require('../models/Class');

// @desc    Create new teacher
// @route   POST /api/teachers
// @access  Private (Admin only)
exports.createTeacher = async (req, res, next) => {
  try {
    const { name, email, password, subjects, classId } = req.body;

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
      role: 'teacher',
    });

    // Create teacher profile
    const teacher = await Teacher.create({
      userId: user._id,
      subjects: subjects || [],
      classId: classId || null,
    });

    // If classId is provided, assign teacher to class
    if (classId) {
      await Class.findByIdAndUpdate(classId, {
        teacherId: teacher._id,
      });
    }

    res.status(201).json({
      success: true,
      message: 'Teacher created successfully',
      teacher: {
        ...teacher._doc,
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

// @desc    Get all teachers
// @route   GET /api/teachers
// @access  Private (Admin)
exports.getAllTeachers = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build query
    let query = Teacher.find();

    // Filter by subjects
    if (req.query.subjects) {
      const subjectList = req.query.subjects.split(',');
      query = query.find({ subjects: { $in: subjectList } });
    }

    // Filter by status
    if (req.query.status) {
      query = query.find({ status: req.query.status });
    }

    // Get total count
    const total = await Teacher.countDocuments(query.getQuery());

    // Execute query with pagination
    const teachers = await query
      .populate('userId', 'name email')
      .populate('classId', 'name')
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      message: 'Teachers retrieved successfully',
      data: teachers,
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

// @desc    Get single teacher
// @route   GET /api/teachers/:id
// @access  Private (Admin)
exports.getTeacher = async (req, res, next) => {
  try {
    const teacher = await Teacher.findById(req.params.id)
      .populate('userId', 'name email')
      .populate('classId', 'name');

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Teacher not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Teacher retrieved successfully',
      data: teacher,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update teacher
// @route   PUT /api/teachers/:id
// @access  Private (Admin only)
exports.updateTeacher = async (req, res, next) => {
  try {
    const { name, subjects, classId, status } = req.body;

    // Find teacher
    const teacher = await Teacher.findById(req.params.id);

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Teacher not found',
      });
    }

    // Update teacher profile
    const updateData = {};
    if (subjects) updateData.subjects = subjects;
    if (status) updateData.status = status;

    // Handle class assignment
    if (classId !== undefined) {
      // Remove from old class
      if (teacher.classId) {
        await Class.findByIdAndUpdate(teacher.classId, {
          teacherId: null,
        });
      }

      // Assign to new class
      if (classId) {
        await Class.findByIdAndUpdate(classId, {
          teacherId: teacher._id,
        });
      }

      updateData.classId = classId;
    }

    const updatedTeacher = await Teacher.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    )
      .populate('userId', 'name email')
      .populate('classId', 'name');

    // Update user name if provided
    if (name) {
      await User.findByIdAndUpdate(teacher.userId, { name });
    }

    res.status(200).json({
      success: true,
      message: 'Teacher updated successfully',
      data: updatedTeacher,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete teacher (soft delete)
// @route   DELETE /api/teachers/:id
// @access  Private (Admin only)
exports.deleteTeacher = async (req, res, next) => {
  try {
    const teacher = await Teacher.findById(req.params.id);

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Teacher not found',
      });
    }

    // Soft delete - mark as inactive
    teacher.status = 'inactive';
    await teacher.save();

    // Remove from class
    if (teacher.classId) {
      await Class.findByIdAndUpdate(teacher.classId, {
        teacherId: null,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Teacher deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Assign teacher to class
// @route   POST /api/teachers/:id/assign-class
// @access  Private (Admin only)
exports.assignClass = async (req, res, next) => {
  try {
    const { classId } = req.body;

    const teacher = await Teacher.findById(req.params.id);

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Teacher not found',
      });
    }

    // Remove from old class if exists
    if (teacher.classId) {
      await Class.findByIdAndUpdate(teacher.classId, {
        teacherId: null,
      });
    }

    // Assign to new class
    teacher.classId = classId || null;
    await teacher.save();

    // Update class with teacher
    if (classId) {
      await Class.findByIdAndUpdate(classId, {
        teacherId: teacher._id,
      });
    }

    const updatedTeacher = await Teacher.findById(req.params.id)
      .populate('userId', 'name email')
      .populate('classId', 'name');

    res.status(200).json({
      success: true,
      message: 'Teacher assigned to class successfully',
      data: updatedTeacher,
    });
  } catch (error) {
    next(error);
  }
};
