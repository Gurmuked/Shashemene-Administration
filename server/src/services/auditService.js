const { AuditLog } = require('../models');

const SENSITIVE_KEYS = new Set([
  'password',
  'passwordhash',
  'token',
  'accesstoken',
  'refreshtoken',
  'resettoken',
  'secret',
  'authorization',
  'cookie',
]);

function sanitizeMetadata(input, depth = 0) {
  if (depth > 3 || input === null || input === undefined) {
    return undefined;
  }
  if (typeof input !== 'object') {
    return input;
  }
  if (Array.isArray(input)) {
    return input.slice(0, 20).map((item) => sanitizeMetadata(item, depth + 1));
  }
  const clean = {};
  for (const [key, value] of Object.entries(input)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      continue;
    }
    const sanitized = sanitizeMetadata(value, depth + 1);
    if (sanitized !== undefined) {
      clean[key] = sanitized;
    }
  }
  return clean;
}

async function recordAuditLog({
  actorId = null,
  action,
  targetType,
  targetId = null,
  metadata = {},
  ipAddress = null,
}) {
  try {
    await AuditLog.create({
      actorId,
      action,
      targetType,
      targetId: targetId ? String(targetId) : null,
      metadata: sanitizeMetadata(metadata) || {},
      ipAddress,
    });
  } catch (err) {
    // Audit persistence failure should be visible in server logs without leaking sensitive fields
    console.error('[AuditLog] Failed to record audit entry:', err.message);
  }
}

module.exports = {
  recordAuditLog,
  sanitizeMetadata,
};
