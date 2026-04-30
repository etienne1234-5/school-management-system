const mongoose = require('mongoose');

const teacherSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    subjects: [
      {
        type: String,
        trim: true,
      },
    ],
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
    },
  },
  {
    timestamps: true,
  }
);

// Index for better query performance
teacherSchema.index({ status: 1 });

module.exports = mongoose.model('Teacher', teacherSchema);
