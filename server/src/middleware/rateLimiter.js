const rateLimit = require('express-rate-limit');
const env = require('../config/env');

function createRateLimiter({ windowMs, max, code = 'RATE_LIMIT_EXCEEDED', message }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        error: {
          code,
          message:
            message || 'Too many requests. Please wait a moment and try again.',
        },
      });
    },
  });
}

const apiLimiter = createRateLimiter({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.isProduction ? 300 : 1000,
  message: 'Too many API requests from this address. Please try again later.',
});

const authLimiter = createRateLimiter({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.isTest ? 200 : env.RATE_LIMIT_AUTH_MAX,
  code: 'AUTH_RATE_LIMITED',
  message: 'Too many authentication attempts. Please try again later.',
});

const trackingLimiter = createRateLimiter({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.isTest ? 200 : env.RATE_LIMIT_TRACKING_MAX,
  code: 'TRACKING_RATE_LIMITED',
  message: 'Too many complaint tracking lookups. Please try again later.',
});

module.exports = {
  createRateLimiter,
  apiLimiter,
  authLimiter,
  trackingLimiter,
};
