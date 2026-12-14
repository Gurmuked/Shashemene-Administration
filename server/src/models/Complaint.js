const mongoose = require('mongoose');
const {
  ALL_COMPLAINT_STATUSES,
  COMPLAINT_STATUSES,
  ALL_PRIORITIES,
  PRIORITIES,
} = require('../constants/domain');

const attachmentSchema = new mongoose.Schema(
  {
    storageKey: { type: String, required: true },
    url: { type: String, default: '' },
    originalName: { type: String, required: true, maxlength: 255 },
    mimeType: { type: String, required: true, maxlength: 100 },
    sizeBytes: { type: Number, required: true, min: 0 },
    provider: { type: String, enum: ['local', 'cloudinary'], required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const complaintSchema = new mongoose.Schema(
  {
    complaintNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    citizenId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 200,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 5000,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    kebeleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Kebele',
      required: true,
    },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
      },
      coordinates: {
        type: [Number],
        validate: {
          validator(coords) {
            if (!coords || coords.length === 0) return true;
            if (coords.length !== 2) return false;
            const [lng, lat] = coords;
            return (
              Number.isFinite(lng) &&
              Number.isFinite(lat) &&
              lng >= -180 &&
              lng <= 180 &&
              lat >= -90 &&
              lat <= 90
            );
          },
          message: 'GeoJSON Point coordinates must be [longitude, latitude].',
        },
      },
    },
    address: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 300,
    },
    attachments: {
      type: [attachmentSchema],
      default: [],
    },
    priority: {
      type: String,
      enum: ALL_PRIORITIES,
      default: PRIORITIES.MEDIUM,
      required: true,
    },
    status: {
      type: String,
      enum: ALL_COMPLAINT_STATUSES,
      default: COMPLAINT_STATUSES.SUBMITTED,
      required: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: null,
      maxlength: 1000,
    },
    duplicateOfComplaintId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      default: null,
    },
    resolutionNote: {
      type: String,
      trim: true,
      default: null,
      maxlength: 2000,
    },
    resolutionRecommendedAt: {
      type: Date,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    closedAt: {
      type: Date,
      default: null,
    },
    dueAt: {
      type: Date,
      default: null,
    },
    reopenRequest: {
      status: {
        type: String,
        enum: ['none', 'pending', 'approved', 'declined'],
        default: 'none',
      },
      reason: { type: String, trim: true, default: null, maxlength: 1000 },
      requestedAt: { type: Date, default: null },
      reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      reviewedAt: { type: Date, default: null },
      decisionNote: { type: String, trim: true, default: null, maxlength: 1000 },
    },
    isSampleFixture: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

complaintSchema.index({ complaintNumber: 1 }, { unique: true });
complaintSchema.index({ citizenId: 1, createdAt: -1 });
complaintSchema.index({ kebeleId: 1, status: 1, createdAt: -1 });
complaintSchema.index({ assignedTo: 1, status: 1, createdAt: -1 });
complaintSchema.index({ categoryId: 1, createdAt: -1 });
complaintSchema.index({ status: 1, priority: 1, createdAt: -1 });
complaintSchema.index({ location: '2dsphere' }, { sparse: true });

module.exports = mongoose.model('Complaint', complaintSchema);
