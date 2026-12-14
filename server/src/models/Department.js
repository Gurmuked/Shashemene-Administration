const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    code: {
      type: String,
      trim: true,
      uppercase: true,
      default: undefined,
      maxlength: 40,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1000,
    },
    categoryIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
      },
    ],
    kebeleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Kebele',
      default: null,
    },
    scope: {
      type: String,
      enum: ['kebele', 'city'],
      required: true,
      default: 'kebele',
    },
    contactDetails: {
      phone: { type: String, trim: true, default: '' },
      email: { type: String, trim: true, lowercase: true, default: '' },
      officeLocation: { type: String, trim: true, default: '' },
    },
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

departmentSchema.index(
  { code: 1 },
  { unique: true, partialFilterExpression: { code: { $type: 'string' } } }
);
departmentSchema.index({ name: 1, scope: 1, kebeleId: 1 });
departmentSchema.index({ categoryIds: 1 });

module.exports = mongoose.model('Department', departmentSchema);
