const Class = require('../models/Class');
const Student = require('../models/Student');
const Teacher = require('../models/Teacher');

// @desc    Create new class
// @route   POST /api/classes
// @access  Private (Admin only)
exports.createClass = async (req, res, next) => {
  try {
    const { name, teacherId } = req.body;

    // Check if class name already exists
    const existingClass = await Class.findOne({ name });
    if (existingClass) {
      return res.status(400).json({
        success: false,
        message: 'Class with this name already exists',
      });
    }

    const classData = { name };

    // Assign teacher if provided
    if (teacherId) {
      classData.teacherId = teacherId;

      // Update teacher with class
      await Teacher.findByIdAndUpdate(teacherId, { classId: classData._id });
    }

    const newClass = await Class.create(classData);

    // Populate teacher for response
    const populatedClass = await Class.findById(newClass._id).populate(
      'teacherId',
      'userId subjects'
    );

    // If teacher assigned, populate user info
    if (populatedClass.teacherId) {
      await populatedClass.teacherId.populate('userId', 'name email');
    }

    res.status(201).json({
      success: true,
      message: 'Class created successfully',
      data: populatedClass,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all classes
// @route   GET /api/classes
// @access  Private (Admin, Teacher)
exports.getAllClasses = async (req, res, next) => {
  try {
    const classes = await Class.find()
      .populate('teacherId', 'userId subjects')
      .populate('students', 'userId')
      .sort({ name: 1 });

    // Populate student user info
    for (let cls of classes) {
      if (cls.students && cls.students.length > 0) {
        for (let student of cls.students) {
          await student.populate('userId', 'name email');
        }
      }
      if (cls.teacherId) {
        await cls.teacherId.populate('userId', 'name email');
      }
    }

    res.status(200).json({
      success: true,
      message: 'Classes retrieved successfully',
      data: classes,
      count: classes.length,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single class
// @route   GET /api/classes/:id
// @access  Private (Admin, Teacher)
exports.getClass = async (req, res, next) => {
  try {
    const classItem = await Class.findById(req.params.id)
      .populate('teacherId', 'userId subjects')
      .populate('students', 'userId parentContact status');

    if (!classItem) {
      return res.status(404).json({
        success: false,
        message: 'Class not found',
      });
    }

    // Populate student and teacher user info
    if (classItem.students && classItem.students.length > 0) {
      for (let student of classItem.students) {
        await student.populate('userId', 'name email');
      }
    }
    if (classItem.teacherId) {
      await classItem.teacherId.populate('userId', 'name email');
    }

    res.status(200).json({
      success: true,
      message: 'Class retrieved successfully',
      data: classItem,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update class
// @route   PUT /api/classes/:id
// @access  Private (Admin only)
exports.updateClass = async (req, res, next) => {
  try {
    const { name, teacherId } = req.body;

    const classItem = await Class.findById(req.params.id);

    if (!classItem) {
      return res.status(404).json({
        success: false,
        message: 'Class not found',
      });
    }

    const updateData = {};
    if (name) updateData.name = name;

    // Handle teacher change
    if (teacherId !== undefined) {
      // Remove from old teacher
      if (classItem.teacherId) {
        await Teacher.findByIdAndUpdate(classItem.teacherId, {
          classId: null,
        });
      }

      // Assign to new teacher
      if (teacherId) {
        await Teacher.findByIdAndUpdate(teacherId, {
          classId: classItem._id,
        });
      }

      updateData.teacherId = teacherId;
    }

    const updatedClass = await Class.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    )
      .populate('teacherId', 'userId subjects')
      .populate('students', 'userId');

    // Populate user info
    if (updatedClass.teacherId) {
      await updatedClass.teacherId.populate('userId', 'name email');
    }
    if (updatedClass.students && updatedClass.students.length > 0) {
      for (let student of updatedClass.students) {
        await student.populate('userId', 'name email');
      }
    }

    res.status(200).json({
      success: true,
      message: 'Class updated successfully',
      data: updatedClass,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete class
// @route   DELETE /api/classes/:id
// @access  Private (Admin only)
exports.deleteClass = async (req, res, next) => {
  try {
    const classItem = await Class.findById(req.params.id);

    if (!classItem) {
      return res.status(404).json({
        success: false,
        message: 'Class not found',
      });
    }

    // Remove teacher from class
    if (classItem.teacherId) {
      await Teacher.findByIdAndUpdate(classItem.teacherId, {
        classId: null,
      });
    }

    // Unassign students from class
    if (classItem.students && classItem.students.length > 0) {
      for (let studentId of classItem.students) {
        await Student.findByIdAndUpdate(studentId, {
          classId: null,
        });
      }
    }

    await Class.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Class deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Assign students to class
// @route   POST /api/classes/:id/students
// @access  Private (Admin only)
exports.assignStudents = async (req, res, next) => {
  try {
    const { studentIds } = req.body;

    if (!studentIds || !Array.isArray(studentIds)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide studentIds array',
      });
    }

    const classItem = await Class.findById(req.params.id);

    if (!classItem) {
      return res.status(404).json({
        success: false,
        message: 'Class not found',
      });
    }

    // Verify students exist
    const students = await Student.find({ _id: { $in: studentIds } });

    if (students.length !== studentIds.length) {
      return res.status(400).json({
        success: false,
        message: 'One or more students not found',
      });
    }

    // Remove students from their current classes
    for (let studentId of studentIds) {
      const student = await Student.findById(studentId);
      if (student.classId && student.classId.toString() !== classItem._id.toString()) {
        await Class.findByIdAndUpdate(student.classId, {
          $pull: { students: studentId },
        });
      }
    }

    // Add students to class
    const updatedClass = await Class.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { students: { $each: studentIds } } },
      { new: true }
    )
      .populate('teacherId', 'userId')
      .populate('students', 'userId parentContact status');

    // Update students' classId
    for (let studentId of studentIds) {
      await Student.findByIdAndUpdate(studentId, {
        classId: classItem._id,
      });
    }

    // Populate user info
    if (updatedClass.students && updatedClass.students.length > 0) {
      for (let student of updatedClass.students) {
        await student.populate('userId', 'name email');
      }
    }
    if (updatedClass.teacherId) {
      await updatedClass.teacherId.populate('userId', 'name email');
    }

    res.status(200).json({
      success: true,
      message: 'Students assigned to class successfully',
      data: updatedClass,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove student from class
// @route   DELETE /api/classes/:id/students/:studentId
// @access  Private (Admin only)
exports.removeStudent = async (req, res, next) => {
  try {
    const { studentId } = req.params;

    const classItem = await Class.findById(req.params.id);

    if (!classItem) {
      return res.status(404).json({
        success: false,
        message: 'Class not found',
      });
    }

    // Remove student from class
    await Class.findByIdAndUpdate(req.params.id, {
      $pull: { students: studentId },
    });

    // Update student's classId
    await Student.findByIdAndUpdate(studentId, {
      classId: null,
    });

    res.status(200).json({
      success: true,
      message: 'Student removed from class successfully',
    });
  } catch (error) {
    next(error);
  }
};
