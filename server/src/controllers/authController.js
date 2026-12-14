const bcrypt = require('bcryptjs');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { ROLES } = require('../constants/domain');
const { User, Kebele } = require('../models');
const {
  hashToken,
  generateRandomToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  setAuthCookies,
  clearAuthCookies,
  getRefreshExpiryDate,
} = require('../services/tokenService');
const { sendEmail } = require('../services/emailService');
const { recordAuditLog } = require('../services/auditService');

function normalizePhone(phone) {
  return phone ? phone.replace(/[\s-]/g, '').trim() : undefined;
}

function buildIdentifierQuery(identifier) {
  const trimmed = identifier.trim();
  if (trimmed.includes('@')) {
    return { email: trimmed.toLowerCase() };
  }
  return { phone: normalizePhone(trimmed) };
}

async function resolveActiveKebele({ kebeleId, kebeleCode }) {
  const query = kebeleId
    ? { _id: kebeleId, isActive: true }
    : { code: String(kebeleCode).trim().toUpperCase(), isActive: true };
  const kebele = await Kebele.findOne(query);
  if (!kebele) {
    throw new AppError(
      'Selected Kebele could not be found or is inactive.',
      400,
      'INVALID_KEBELE'
    );
  }
  return kebele;
}

async function issueSessionTokens(user, res) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const refreshHash = hashToken(refreshToken);
  const now = new Date();

  const existingValid = (user.refreshTokenHashes || []).filter(
    (entry) => entry.expiresAt > now
  );
  user.refreshTokenHashes = [
    ...existingValid.slice(-4),
    { tokenHash: refreshHash, expiresAt: getRefreshExpiryDate() },
  ];
  await user.save();

  setAuthCookies(res, { accessToken, refreshToken });
  return { accessToken, refreshToken };
}

async function formatUserResponse(user) {
  const populated = await User.findById(user._id)
    .populate('kebeleId', 'name code')
    .populate('kebeleIds', 'name code')
    .populate('departmentId', 'name code scope');
  return populated.toJSON();
}

async function register(req, res) {
  const { fullName, email, phone, kebeleId, kebeleCode, password, preferredLanguage } =
    req.body;

  const normalizedEmail = email ? email.trim().toLowerCase() : undefined;
  const normalizedPhone = normalizePhone(phone);

  const duplicateChecks = [];
  if (normalizedEmail) duplicateChecks.push({ email: normalizedEmail });
  if (normalizedPhone) duplicateChecks.push({ phone: normalizedPhone });

  const existing = await User.findOne({ $or: duplicateChecks });
  if (existing) {
    throw new AppError(
      'An account with that email or phone number already exists.',
      409,
      'DUPLICATE_ACCOUNT'
    );
  }

  const kebele = await resolveActiveKebele({ kebeleId, kebeleCode });
  const saltRounds = env.isTest ? 8 : 12;
  const passwordHash = await bcrypt.hash(password, saltRounds);

  // Force citizen role on self-registration regardless of any client input (SRS §3.2)
  const user = await User.create({
    fullName: fullName.trim(),
    email: normalizedEmail,
    phone: normalizedPhone,
    passwordHash,
    role: ROLES.CITIZEN,
    kebeleId: kebele._id,
    kebeleIds: [kebele._id],
    preferredLanguage: preferredLanguage || 'en',
    isActive: true,
  });

  await issueSessionTokens(user, res);
  await recordAuditLog({
    actorId: user._id,
    action: 'auth.register',
    targetType: 'User',
    targetId: user._id,
    metadata: { role: user.role, kebeleCode: kebele.code },
    ipAddress: req.ip,
  });

  const userProfile = await formatUserResponse(user);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Citizen account registered successfully.',
    data: { user: userProfile },
  });
}

async function login(req, res) {
  const { identifier, password } = req.body;
  const query = buildIdentifierQuery(identifier);

  const user = await User.findOne(query).select('+passwordHash +refreshTokenHashes');
  if (!user) {
    throw new AppError('Invalid credentials.', 401, 'INVALID_CREDENTIALS');
  }
  if (!user.isActive) {
    throw new AppError(
      'This account has been deactivated. Contact an administrator.',
      403,
      'ACCOUNT_DEACTIVATED'
    );
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    throw new AppError('Invalid credentials.', 401, 'INVALID_CREDENTIALS');
  }

  await issueSessionTokens(user, res);
  await recordAuditLog({
    actorId: user._id,
    action: 'auth.login',
    targetType: 'User',
    targetId: user._id,
    metadata: { role: user.role },
    ipAddress: req.ip,
  });

  const userProfile = await formatUserResponse(user);
  return sendSuccess(res, {
    message: 'Signed in successfully.',
    data: { user: userProfile },
  });
}

async function refresh(req, res) {
  const rawRefreshToken = req.cookies?.refreshToken;
  if (!rawRefreshToken) {
    throw new AppError('Refresh token is missing.', 401, 'UNAUTHORIZED');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(rawRefreshToken);
  } catch {
    clearAuthCookies(res);
    throw new AppError('Refresh session is invalid or expired.', 401, 'INVALID_TOKEN');
  }

  const incomingHash = hashToken(rawRefreshToken);
  const user = await User.findById(decoded.sub).select('+refreshTokenHashes');
  if (!user || !user.isActive) {
    clearAuthCookies(res);
    throw new AppError('Account is unavailable.', 401, 'ACCOUNT_INACTIVE');
  }

  const now = new Date();
  const hasMatch = (user.refreshTokenHashes || []).some(
    (entry) => entry.tokenHash === incomingHash && entry.expiresAt > now
  );

  if (!hasMatch) {
    clearAuthCookies(res);
    throw new AppError('Refresh session is no longer valid.', 401, 'TOKEN_REVOKED');
  }

  user.refreshTokenHashes = user.refreshTokenHashes.filter(
    (entry) => entry.tokenHash !== incomingHash && entry.expiresAt > now
  );
  await issueSessionTokens(user, res);

  const userProfile = await formatUserResponse(user);
  return sendSuccess(res, {
    message: 'Session refreshed.',
    data: { user: userProfile },
  });
}

async function logout(req, res) {
  const rawRefreshToken = req.cookies?.refreshToken;
  let actorId = null;

  if (rawRefreshToken) {
    try {
      const decoded = verifyRefreshToken(rawRefreshToken);
      const tokenHash = hashToken(rawRefreshToken);
      const user = await User.findById(decoded.sub).select('+refreshTokenHashes');
      if (user) {
        actorId = user._id;
        user.refreshTokenHashes = (user.refreshTokenHashes || []).filter(
          (entry) => entry.tokenHash !== tokenHash
        );
        await user.save();
      }
    } catch {
      // Clear cookies even if the refresh token already expired
    }
  }

  clearAuthCookies(res);
  if (actorId) {
    await recordAuditLog({
      actorId,
      action: 'auth.logout',
      targetType: 'User',
      targetId: actorId,
      ipAddress: req.ip,
    });
  }

  return sendSuccess(res, {
    message: 'Signed out successfully.',
    data: null,
  });
}

async function forgotPassword(req, res) {
  const { identifier } = req.body;
  const query = buildIdentifierQuery(identifier);
  const user = await User.findOne(query);

  if (user && user.isActive && user.email) {
    const rawResetToken = generateRandomToken(24);
    user.passwordResetTokenHash = hashToken(rawResetToken);
    user.passwordResetExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    const resetUrl = `${env.CLIENT_URL}/reset-password?token=${rawResetToken}`;
    await sendEmail({
      to: user.email,
      subject: 'SSCRCMS Password Reset Request',
      text: `Use the following link within 30 minutes to reset your password: ${resetUrl}`,
      meta: { resetToken: rawResetToken, userId: String(user._id) },
    });

    await recordAuditLog({
      actorId: user._id,
      action: 'auth.forgot_password_requested',
      targetType: 'User',
      targetId: user._id,
      ipAddress: req.ip,
    });
  }

  return sendSuccess(res, {
    message:
      'If an active account matches that contact, password reset instructions have been sent.',
    data: null,
  });
}

async function resetPassword(req, res) {
  const { token, newPassword } = req.body;
  const tokenHash = hashToken(token);

  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpiresAt: { $gt: new Date() },
  }).select('+passwordResetTokenHash +passwordResetExpiresAt +refreshTokenHashes');

  if (!user || !user.isActive) {
    throw new AppError(
      'Password reset token is invalid or has expired.',
      400,
      'INVALID_RESET_TOKEN'
    );
  }

  const saltRounds = env.isTest ? 8 : 12;
  user.passwordHash = await bcrypt.hash(newPassword, saltRounds);
  user.passwordResetTokenHash = null;
  user.passwordResetExpiresAt = null;
  user.refreshTokenHashes = [];
  await user.save();

  clearAuthCookies(res);
  await recordAuditLog({
    actorId: user._id,
    action: 'auth.password_reset',
    targetType: 'User',
    targetId: user._id,
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Password has been reset successfully. Please sign in again.',
    data: null,
  });
}

async function getMe(req, res) {
  const userProfile = await formatUserResponse(req.user);
  return sendSuccess(res, {
    message: 'Authenticated profile retrieved.',
    data: { user: userProfile },
  });
}

async function updateMe(req, res) {
  const { fullName, email, phone, preferredLanguage, kebeleId, kebeleCode } = req.body;
  const user = await User.findById(req.user._id);

  if ((kebeleId || kebeleCode) && user.role !== ROLES.CITIZEN) {
    throw new AppError(
      'Administrative users cannot modify their own Kebele scope.',
      403,
      'KEBELE_SCOPE_SELF_EDIT_FORBIDDEN'
    );
  }

  if (fullName !== undefined) {
    user.fullName = fullName.trim();
  }
  if (preferredLanguage !== undefined) {
    user.preferredLanguage = preferredLanguage;
  }
  if (email !== undefined) {
    const normalizedEmail = email.trim().toLowerCase();
    if (normalizedEmail !== user.email) {
      const exists = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      });
      if (exists) {
        throw new AppError('Email address is already in use.', 409, 'DUPLICATE_EMAIL');
      }
      user.email = normalizedEmail;
      user.emailVerified = false;
    }
  }
  if (phone !== undefined) {
    const normalizedPhone = normalizePhone(phone);
    if (normalizedPhone !== user.phone) {
      const exists = await User.findOne({
        phone: normalizedPhone,
        _id: { $ne: user._id },
      });
      if (exists) {
        throw new AppError('Phone number is already in use.', 409, 'DUPLICATE_PHONE');
      }
      user.phone = normalizedPhone;
      user.phoneVerified = false;
    }
  }
  if ((kebeleId || kebeleCode) && user.role === ROLES.CITIZEN) {
    const kebele = await resolveActiveKebele({ kebeleId, kebeleCode });
    user.kebeleId = kebele._id;
    user.kebeleIds = [kebele._id];
  }

  await user.save();
  const userProfile = await formatUserResponse(user);
  return sendSuccess(res, {
    message: 'Profile updated successfully.',
    data: { user: userProfile },
  });
}

async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');

  const matches = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!matches) {
    throw new AppError(
      'Current password is incorrect.',
      400,
      'INVALID_CURRENT_PASSWORD'
    );
  }

  const saltRounds = env.isTest ? 8 : 12;
  user.passwordHash = await bcrypt.hash(newPassword, saltRounds);
  await user.save();

  await recordAuditLog({
    actorId: user._id,
    action: 'auth.password_changed',
    targetType: 'User',
    targetId: user._id,
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    message: 'Password updated successfully.',
    data: null,
  });
}

module.exports = {
  register,
  login,
  refresh,
  logout,
  forgotPassword,
  resetPassword,
  getMe,
  updateMe,
  changePassword,
};
