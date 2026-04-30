const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const Class = require('../models/Class');
const Teacher = require('../models/Teacher');

// @desc    Mark attendance
// @route   POST /api/attendance
// @access  Private (Teacher only)
exports.markAttendance = async (req, res, next) => {
  try {
    const { studentId, classId, date, status } = req.body;

    if (!studentId || !classId || !date || !status) {
      return res.status(400).json({
        success: false,
        message: 'Please provide studentId, classId, date, and status',
      });
    }

    // Verify teacher can mark attendance for this class
    if (req.user.role === 'teacher') {
      const teacher = await Teacher.findOne({ userId: req.user._id });
      if (!teacher || teacher.classId?.toString() !== classId) {
        return res.status(403).json({
          success: false,
          message: 'You can only mark attendance for your assigned class',
        });
      }
    }

    // Check if student belongs to this class
    const student = await Student.findById(studentId);
    if (!student || student.classId?.toString() !== classId) {
      return res.status(400).json({
        success: false,
        message: 'Student does not belong to this class',
      });
    }

    // Parse date
    const attendanceDate = new Date(date);
    attendanceDate.setHours(0, 0, 0, 0);

    // Find existing attendance for this student on this date
    const existingAttendance = await Attendance.findOne({
      studentId,
      date: attendanceDate,
    });

    if (existingAttendance) {
      // Update existing attendance
      existingAttendance.status = status;
      existingAttendance.markedBy = req.teacher?._id;
      await existingAttendance.save();

      return res.status(200).json({
        success: true,
        message: 'Attendance updated successfully',
        data: existingAttendance,
      });
    }

    // Find teacher ID
    let teacherDoc = null;
    if (req.user.role === 'teacher') {
      teacherDoc = await Teacher.findOne({ userId: req.user._id });
    }

    // Create new attendance
    const attendance = await Attendance.create({
      studentId,
      classId,
      date: attendanceDate,
      status,
      markedBy: teacherDoc?._id,
    });

    res.status(201).json({
      success: true,
      message: 'Attendance marked successfully',
      data: attendance,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark bulk attendance
// @route   POST /api/attendance/bulk
// @access  Private (Teacher only)
exports.markBulkAttendance = async (req, res, next) => {
  try {
    const { classId, date, records } = req.body;

    if (!classId || !date || !records || !Array.isArray(records)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide classId, date, and records array',
      });
    }

    // Verify teacher can mark attendance for this class
    if (req.user.role === 'teacher') {
      const teacher = await Teacher.findOne({ userId: req.user._id });
      if (!teacher || teacher.classId?.toString() !== classId) {
        return res.status(403).json({
          success: false,
          message: 'You can only mark attendance for your assigned class',
        });
      }
    }

    // Parse date
    const attendanceDate = new Date(date);
    attendanceDate.setHours(0, 0, 0, 0);

    // Find teacher ID
    let teacherDoc = null;
    if (req.user.role === 'teacher') {
      teacherDoc = await Teacher.findOne({ userId: req.user._id });
    }

    // Process each record
    const createdRecords = [];
    const errors = [];

    for (const record of records) {
      try {
        const { studentId, status } = record;

        // Check if student belongs to this class
        const student = await Student.findById(studentId);
        if (!student || student.classId?.toString() !== classId) {
          errors.push(`Student ${studentId} does not belong to this class`);
          continue;
        }

        // Find existing attendance
        const existingAttendance = await Attendance.findOne({
          studentId,
          date: attendanceDate,
        });

        if (existingAttendance) {
          existingAttendance.status = status;
          existingAttendance.markedBy = teacherDoc?._id;
          await existingAttendance.save();
          createdRecords.push(existingAttendance);
        } else {
          const attendance = await Attendance.create({
            studentId,
            classId,
            date: attendanceDate,
            status,
            markedBy: teacherDoc?._id,
          });
          createdRecords.push(attendance);
        }
      } catch (err) {
        errors.push(`Error processing record: ${err.message}`);
      }
    }

    res.status(201).json({
      success: true,
      message: 'Bulk attendance marked',
      data: createdRecords,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get attendance by date
// @route   GET /api/attendance
// @access  Private (Admin, Teacher)
exports.getAttendanceByDate = async (req, res, next) => {
  try {
    const { date, classId } = req.query;

    if (!date) {
      return res.status(400).json({
        success: false,
        message: 'Please provide date',
      });
    }

    const attendanceDate = new Date(date);
    attendanceDate.setHours(0, 0, 0, 0);

    let query = { date: attendanceDate };

    if (classId) {
      query.classId = classId;
    }

    // If teacher, only show their class
    if (req.user.role === 'teacher') {
      const teacher = await Teacher.findOne({ userId: req.user._id });
      if (teacher && teacher.classId) {
        query.classId = teacher.classId;
      }
    }

    const attendance = await Attendance.find(query)
      .populate('studentId', 'userId parentContact')
      .populate('classId', 'name')
      .populate('markedBy', 'userId');

    // Populate student user info
    for (let record of attendance) {
      if (record.studentId) {
        await record.studentId.populate('userId', 'name email');
      }
      if (record.markedBy) {
        await record.markedBy.populate('userId', 'name');
      }
    }

    res.status(200).json({
      success: true,
      message: 'Attendance retrieved successfully',
      data: attendance,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get student attendance
// @route   GET /api/attendance/student/:studentId
// @access  Private (Admin, Teacher, Student)
exports.getStudentAttendance = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const { startDate, endDate } = req.query;

    // If student, only view own attendance
    if (req.user.role === 'student') {
      const student = await Student.findOne({ userId: req.user._id });
      if (!student || student._id.toString() !== studentId) {
        return res.status(403).json({
          success: false,
          message: 'You can only view your own attendance',
        });
      }
    }

    let query = { studentId };

    if (startDate || endDate) {
      query.date = {};
      if (startDate) {
        query.date.$gte = new Date(startDate);
      }
      if (endDate) {
        query.date.$lte = new Date(endDate);
      }
    }

    const attendance = await Attendance.find(query)
      .populate('classId', 'name')
      .populate('markedBy', 'userId')
      .sort({ date: -1 });

    // Populate marked by user info
    for (let record of attendance) {
      if (record.markedBy) {
        await record.markedBy.populate('userId', 'name');
      }
    }

    res.status(200).json({
      success: true,
      message: 'Student attendance retrieved successfully',
      data: attendance,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get attendance summary
// @route   GET /api/attendance/summary
// @access  Private (Admin, Teacher)
exports.getAttendanceSummary = async (req, res, next) => {
  try {
    const { studentId, classId, startDate, endDate } = req.query;

    let query = {};

    if (studentId) {
      query.studentId = studentId;
    }

    if (classId) {
      query.classId = classId;
    }

    // If teacher, only show their class
    if (req.user.role === 'teacher') {
      const teacher = await Teacher.findOne({ userId: req.user._id });
      if (teacher && teacher.classId) {
        query.classId = teacher.classId;
      }
    }

    if (startDate || endDate) {
      query.date = {};
      if (startDate) {
        query.date.$gte = new Date(startDate);
      }
      if (endDate) {
        query.date.$lte = new Date(endDate);
      }
    }

    const attendance = await Attendance.find(query);

    // Calculate summary
    const total = attendance.length;
    const present = attendance.filter((a) => a.status === 'present').length;
    const absent = attendance.filter((a) => a.status === 'absent').length;
    const late = attendance.filter((a) => a.status === 'late').length;

    const percentage = total > 0 ? ((present + late) / total) * 100 : 0;

    res.status(200).json({
      success: true,
      message: 'Attendance summary retrieved successfully',
      data: {
        total,
        present,
        absent,
        late,
        percentage: percentage.toFixed(2),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get attendance by class
// @route   GET /api/attendance/class/:classId
// @access  Private (Admin, Teacher)
exports.getAttendanceByClass = async (req, res, next) => {
  try {
    const { classId } = req.params;
    const { date } = req.query;

    // If teacher, only show their class
    if (req.user.role === 'teacher') {
      const teacher = await Teacher.findOne({ userId: req.user._id });
      if (teacher && teacher.classId?.toString() !== classId) {
        return res.status(403).json({
          success: false,
          message: 'You can only view attendance for your assigned class',
        });
      }
    }

    let query = { classId };

    if (date) {
      const attendanceDate = new Date(date);
      attendanceDate.setHours(0, 0, 0, 0);
      query.date = attendanceDate;
    }

    const attendance = await Attendance.find(query)
      .populate('studentId', 'userId parentContact')
      .populate('classId', 'name')
      .populate('markedBy', 'userId')
      .sort({ date: -1 });

    // Populate student user info
    for (let record of attendance) {
      if (record.studentId) {
        await record.studentId.populate('userId', 'name email');
      }
      if (record.markedBy) {
        await record.markedBy.populate('userId', 'name');
      }
    }

    res.status(200).json({
      success: true,
      message: 'Attendance retrieved successfully',
      data: attendance,
    });
  } catch (error) {
    next(error);
  }
};
