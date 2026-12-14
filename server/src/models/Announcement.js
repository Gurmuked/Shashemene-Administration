const mongoose = require('mongoose');

const announcementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
    },
    body: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000,
    },
    audienceType: {
      type: String,
      enum: ['public', 'citizens', 'kebele_staff', 'all_staff'],
      default: 'public',
      required: true,
    },
    kebeleIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Kebele',
      },
    ],
    startAt: {
      type: Date,
      default: Date.now,
    },
    endAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

announcementSchema.index({ audienceType: 1, isActive: 1, startAt: 1, endAt: 1 });
announcementSchema.index({ kebeleIds: 1 });

module.exports = mongoose.model('Announcement', announcementSchema);
