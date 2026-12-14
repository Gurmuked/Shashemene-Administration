const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema(
  {
    complaintId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      required: true,
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1000,
    },
    assignedAt: {
      type: Date,
      default: Date.now,
    },
    dueAt: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['active', 'reassigned', 'completed', 'cancelled'],
      default: 'active',
      required: true,
    },
    endedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

assignmentSchema.index({ complaintId: 1, createdAt: -1 });
assignmentSchema.index({ assignedTo: 1, status: 1 });
assignmentSchema.index({ departmentId: 1, status: 1 });

module.exports = mongoose.model('Assignment', assignmentSchema);
