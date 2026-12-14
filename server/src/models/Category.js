const mongoose = require('mongoose');
const { ALL_PRIORITIES, PRIORITIES } = require('../constants/domain');

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 80,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    examples: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    defaultPriority: {
      type: String,
      enum: ALL_PRIORITIES,
      default: PRIORITIES.MEDIUM,
    },
    routingGuidance: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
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

categorySchema.index({ slug: 1 }, { unique: true });
categorySchema.index({ isActive: 1, name: 1 });

module.exports = mongoose.model('Category', categorySchema);
