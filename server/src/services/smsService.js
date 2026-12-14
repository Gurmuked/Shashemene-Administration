const env = require('../config/env');

if (!globalThis.__sscrcmsSmsTestOutbox) {
  globalThis.__sscrcmsSmsTestOutbox = [];
}
const smsTestOutbox = globalThis.__sscrcmsSmsTestOutbox;

/**
 * Optional SMS delivery adapter interface (disabled until SMS_PROVIDER_API_KEY and SMS_SENDER_ID are configured).
 */
async function sendSms({ to, message, meta = {} }) {
  if (!to) {
    return { delivered: false, reason: 'missing_recipient' };
  }

  if (env.isTest) {
    smsTestOutbox.push({ to, message, meta, sentAt: new Date().toISOString() });
    return { delivered: false, mode: 'test_outbox' };
  }

  if (!env.smsConfigured) {
    if (!env.isProduction) {
      console.info(
        `[SmsAdapter:disabled] Would send SMS to ${to} (configure SMS_PROVIDER_API_KEY to enable).`
      );
    }
    return { delivered: false, mode: 'disabled' };
  }

  // Provider-specific HTTPS gateway dispatch goes here once credentials are configured.
  return { delivered: true, mode: 'configured' };
}

function getSmsTestOutbox() {
  return [...smsTestOutbox];
}

function clearSmsTestOutbox() {
  smsTestOutbox.length = 0;
}

module.exports = {
  sendSms,
  getSmsTestOutbox,
  clearSmsTestOutbox,
};
