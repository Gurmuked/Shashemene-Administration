const AppError = require('../utils/AppError');
const env = require('../config/env');
const { User } = require('../models');
const { verifyAccessToken } = require('../services/tokenService');
const {
  getEffectiveKebeleIds,
  assertKebeleScope,
} = require('../services/authorizationService');

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

function verifyCsrfOriginIfCookieAuth(req) {
  const method = req.method.toUpperCase();
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) return;

  const hasCookieToken = Boolean(
    req.cookies?.accessToken || req.cookies?.refreshToken
  );
  if (!hasCookieToken) return;

  const origin = req.headers.origin;
  if (origin && origin !== env.CLIENT_URL) {
    throw new AppError(
      'Cross-site request rejected by origin policy.',
      403,
      'CSRF_ORIGIN_MISMATCH'
    );
  }
}

async function authenticate(req, _res, next) {
  try {
    verifyCsrfOriginIfCookieAuth(req);

    const token = req.cookies?.accessToken || extractBearerToken(req);
    if (!token) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch {
      throw new AppError(
        'Your session has expired or is invalid. Please sign in again.',
        401,
        'INVALID_TOKEN'
      );
    }

    const user = await User.findById(decoded.sub);
    if (!user || !user.isActive) {
      throw new AppError(
        'Account is unavailable or deactivated.',
        401,
        'ACCOUNT_INACTIVE'
      );
    }

    req.user = user;
    req.effectiveKebeleIds = getEffectiveKebeleIds(user);
    next();
  } catch (err) {
    next(err);
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          'You do not have permission to perform this action.',
          403,
          'FORBIDDEN'
        )
      );
    }
    return next();
  };
}

function enforceKebeleScope(extractTargetKebeleId) {
  return (req, _res, next) => {
    try {
      const targetKebeleId =
        typeof extractTargetKebeleId === 'function'
          ? extractTargetKebeleId(req)
          : req.params.kebeleId || req.body?.kebeleId || req.query?.kebeleId;
      assertKebeleScope(req.user, targetKebeleId);
      next();
    } catch (err) {
      next(err);
    }
  };
}

module.exports = {
  authenticate,
  authorizeRoles,
  enforceKebeleScope,
  verifyCsrfOriginIfCookieAuth,
};
