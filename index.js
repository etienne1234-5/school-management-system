require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('../config/db');
const errorHandler = require('../middleware/errorHandler');

const authRoutes = require('../routes/auth');
const adminRoutes = require('../routes/admins');
const studentRoutes = require('../routes/students');
const teacherRoutes = require('../routes/teachers');
const classRoutes = require('../routes/classes');
const subjectRoutes = require('../routes/subjects');
const attendanceRoutes = require('../routes/attendance');

const app = express();

app.use(express.json());
app.use(cors());

// Cache the DB connection across invocations (see explanation below)
let isConnected = false;
app.use(async (req, res, next) => {
  if (!isConnected) {
    await connectDB();
    isConnected = true;
  }
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/admins', adminRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/teachers', teacherRoutes);
app.use('/api/classes', classRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/attendance', attendanceRoutes);

app.get('/api/health', (req, res) => {
  res.status(200).json({ success: true, message: 'API is running', timestamp: new Date().toISOString() });
});

app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }));
app.use(errorHandler);

// NOTE: no app.listen() — Vercel invokes the exported app directly
module.exports = app;