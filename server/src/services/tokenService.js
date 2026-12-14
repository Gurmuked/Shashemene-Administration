const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');

const REFERENCE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function parseDurationMs(value, fallbackMs) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const match = String(value || '').trim().match(/^(\d+)([smhd])$/i);
  if (!match) return fallbackMs;
  const amount = Number.parseInt(match[1], 10);
  const unit = match[2].toLowerCase();
  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return amount * multipliers[unit];
}

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

function generateRandomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

function generateComplaintNumber(year = new Date().getUTCFullYear()) {
  const bytes = crypto.randomBytes(6);
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += REFERENCE_ALPHABET[bytes[i] % REFERENCE_ALPHABET.length];
  }
  return `SHS-${year}-${suffix}`;
}

function signAccessToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
    },
    env.ACCESS_TOKEN_SECRET,
    { expiresIn: env.ACCESS_TOKEN_EXPIRES_IN }
  );
}

function signRefreshToken(user, jti = generateRandomToken(16)) {
  return jwt.sign(
    {
      sub: String(user._id),
      jti,
    },
    env.REFRESH_TOKEN_SECRET,
    { expiresIn: env.REFRESH_TOKEN_EXPIRES_IN }
  );
}

function verifyAccessToken(token) {
  return jwt.verify(token, env.ACCESS_TOKEN_SECRET);
}

function verifyRefreshToken(token) {
  return jwt.verify(token, env.REFRESH_TOKEN_SECRET);
}

function buildCookieOptions(maxAgeMs) {
  return {
    httpOnly: true,
    secure: Boolean(env.COOKIE_SECURE || env.isProduction),
    sameSite: 'lax',
    maxAge: maxAgeMs,
    path: '/',
  };
}

function setAuthCookies(res, { accessToken, refreshToken }) {
  const accessMs = parseDurationMs(env.ACCESS_TOKEN_EXPIRES_IN, 15 * 60 * 1000);
  const refreshMs = parseDurationMs(
    env.REFRESH_TOKEN_EXPIRES_IN,
    7 * 24 * 60 * 60 * 1000
  );

  res.cookie('accessToken', accessToken, buildCookieOptions(accessMs));
  res.cookie('refreshToken', refreshToken, buildCookieOptions(refreshMs));
}

function clearAuthCookies(res) {
  const base = {
    httpOnly: true,
    secure: Boolean(env.COOKIE_SECURE || env.isProduction),
    sameSite: 'lax',
    path: '/',
  };
  res.clearCookie('accessToken', base);
  res.clearCookie('refreshToken', base);
}

function getRefreshExpiryDate() {
  const refreshMs = parseDurationMs(
    env.REFRESH_TOKEN_EXPIRES_IN,
    7 * 24 * 60 * 60 * 1000
  );
  return new Date(Date.now() + refreshMs);
}

module.exports = {
  hashToken,
  generateRandomToken,
  generateComplaintNumber,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  setAuthCookies,
  clearAuthCookies,
  getRefreshExpiryDate,
};
