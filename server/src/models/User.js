const mongoose = require('mongoose');
const { ALL_ROLES, ROLES, SUPPORTED_LOCALES } = require('../constants/domain');

const refreshTokenEntrySchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: undefined,
    },
    phone: {
      type: String,
      trim: true,
      default: undefined,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ALL_ROLES,
      default: ROLES.CITIZEN,
      required: true,
    },
    kebeleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Kebele',
      default: null,
    },
    kebeleIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Kebele',
      },
    ],
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },
    preferredLanguage: {
      type: String,
      enum: SUPPORTED_LOCALES,
      default: 'en',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    phoneVerified: {
      type: Boolean,
      default: false,
    },
    refreshTokenHashes: {
      type: [refreshTokenEntrySchema],
      default: [],
      select: false,
    },
    passwordResetTokenHash: {
      type: String,
      default: null,
      select: false,
    },
    passwordResetExpiresAt: {
      type: Date,
      default: null,
      select: false,
    },
    isSampleFixture: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.refreshTokenHashes;
        delete ret.passwordResetTokenHash;
        delete ret.passwordResetExpiresAt;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.refreshTokenHashes;
        delete ret.passwordResetTokenHash;
        delete ret.passwordResetExpiresAt;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Keep kebeleId and kebeleIds synchronized so single- and multi-Kebele scopes stay consistent.
userSchema.pre('validate', function syncKebeleScope() {
  if (this.phone) {
    this.phone = this.phone.replace(/[\s-]/g, '');
  }

  const uniqueIds = new Map();
  if (this.kebeleId) {
    uniqueIds.set(String(this.kebeleId), this.kebeleId);
  }
  if (Array.isArray(this.kebeleIds)) {
    for (const id of this.kebeleIds) {
      if (id) uniqueIds.set(String(id), id);
    }
  }
  const merged = Array.from(uniqueIds.values());
  this.kebeleIds = merged;
  if (!this.kebeleId && merged.length > 0) {
    this.kebeleId = merged[0];
  }
});

userSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { email: { $type: 'string' } } }
);
userSchema.index(
  { phone: 1 },
  { unique: true, partialFilterExpression: { phone: { $type: 'string' } } }
);
userSchema.index({ role: 1, kebeleId: 1 });
userSchema.index({ kebeleIds: 1 });

module.exports = mongoose.model('User', userSchema);
