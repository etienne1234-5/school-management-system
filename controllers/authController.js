

exports.register = async (req, res, next) => {
  console.log('ADMIN_SECRET from env:', process.env.ADMIN_SECRET);
  console.log('adminSecret from request:', req.body.adminSecret);

  // ... rest of your code
}
const User = require('../models/User');
const jwt = require('jsonwebtoken');

// ─────────────────────────────────────────────
// Helper: sign JWT and send response
// ─────────────────────────────────────────────
const sendTokenResponse = (user, statusCode, res) => {
  const token = jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '30d' }
  );

  res.status(statusCode).json({
    success: true,
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
};

// ─────────────────────────────────────────────
// @desc    Register
// @route   POST /api/auth/register
// @access  Public
//
// HOW ROLES WORK:
//   - No role field sent  → always becomes 'student'
//   - role: 'teacher'     → always becomes 'student' (teachers created by admin only)
//   - role: 'admin'       → requires correct ADMIN_SECRET in request body
// ─────────────────────────────────────────────
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role, adminSecret } = req.body;

    // ── Basic validation ──────────────────────
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, and password.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters.',
      });
    }

    // ── Check email not already taken ─────────
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Email is already registered.',
      });
    }

    // ── Role assignment logic ─────────────────
    let assignedRole = 'student'; // safe default for everyone

    if (role === 'admin') {
      // Must supply the correct secret key to claim admin role
      if (!adminSecret) {
        return res.status(403).json({
          success: false,
          message: 'Admin secret key is required to register as admin.',
        });
      }

      if (adminSecret !== process.env.ADMIN_SECRET) {
        return res.status(403).json({
          success: false,
          message: 'Invalid admin secret key.',
        });
      }

      // Secret matched — grant admin role
      assignedRole = 'admin';
    }

    // Note: role: 'teacher' on this public route is silently treated as student.
    // Teachers are created by admin only via POST /api/teachers.

    // ── Create user ───────────────────────────
    const user = await User.create({
      name,
      email,
      password,
      role: assignedRole,
    });

    sendTokenResponse(user, 201, res);
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// @desc    Login
// @route   POST /api/auth/login
// @access  Public
// ─────────────────────────────────────────────
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password.',
      });
    }

    // Must select password manually since select: false in schema
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials.',
      });
    }

    sendTokenResponse(user, 200, res);
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
// ─────────────────────────────────────────────
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};
