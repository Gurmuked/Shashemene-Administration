const mongoose = require('mongoose');
const { ALL_COMPLAINT_STATUSES } = require('../constants/domain');

function blockMutation() {
  throw new Error('ComplaintUpdate records are append-only and cannot be modified or deleted.');
}

const complaintUpdateSchema = new mongoose.Schema(
  {
    complaintId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      required: true,
      immutable: true,
    },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    previousStatus: {
      type: String,
      enum: [...ALL_COMPLAINT_STATUSES, null],
      default: null,
      immutable: true,
    },
    newStatus: {
      type: String,
      enum: ALL_COMPLAINT_STATUSES,
      required: true,
      immutable: true,
    },
    comment: {
      type: String,
      trim: true,
      default: '',
      maxlength: 2000,
      immutable: true,
    },
    isInternal: {
      type: Boolean,
      default: false,
      immutable: true,
    },
    attachmentRefs: {
      type: [
        {
          storageKey: { type: String, required: true },
          originalName: { type: String, required: true },
          mimeType: { type: String, required: true },
          sizeBytes: { type: Number, required: true },
          provider: { type: String, enum: ['local', 'cloudinary'], required: true },
        },
      ],
      default: [],
      immutable: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      immutable: true,
    },
  },
  {
    timestamps: false,
  }
);

complaintUpdateSchema.pre('updateOne', blockMutation);
complaintUpdateSchema.pre('updateMany', blockMutation);
complaintUpdateSchema.pre('findOneAndUpdate', blockMutation);
complaintUpdateSchema.pre('findOneAndDelete', blockMutation);
complaintUpdateSchema.pre('deleteOne', blockMutation);

complaintUpdateSchema.index({ complaintId: 1, createdAt: 1 });

module.exports = mongoose.model('ComplaintUpdate', complaintUpdateSchema);
