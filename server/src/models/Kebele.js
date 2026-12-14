const mongoose = require('mongoose');

const kebeleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 40,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1000,
    },
    boundary: {
      type: {
        type: String,
        enum: ['Polygon', 'MultiPolygon'],
      },
      coordinates: {
        type: mongoose.Schema.Types.Mixed,
      },
    },
    adminUserIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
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

kebeleSchema.index({ code: 1 }, { unique: true });
kebeleSchema.index({ isActive: 1, name: 1 });

module.exports = mongoose.model('Kebele', kebeleSchema);
