const express = require('express');
const { getDatabaseStatus } = require('../config/db');
const env = require('../config/env');
const { sendSuccess } = require('../utils/apiResponse');

const router = express.Router();

router.get('/', (_req, res) => {
  const dbStatus = getDatabaseStatus();

  return sendSuccess(res, {
    message: 'SSCRCMS API service is operational.',
    data: {
      service: 'shashemene-sscrcms-api',
      version: '1.0.0',
      environment: env.NODE_ENV,
      database: dbStatus,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      integrations: {
        cloudinary: env.cloudinaryConfigured ? 'configured' : 'local_fallback',
        email: env.emailConfigured ? 'configured' : 'disabled',
        sms: env.smsConfigured ? 'configured' : 'disabled',
      },
    },
  });
});

module.exports = router;
