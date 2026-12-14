const env = require('../config/env');

if (!globalThis.__sscrcmsEmailTestOutbox) {
  globalThis.__sscrcmsEmailTestOutbox = [];
}
const testOutbox = globalThis.__sscrcmsEmailTestOutbox;

/**
 * Email delivery adapter interface (disabled until EMAIL_PROVIDER_API_KEY and EMAIL_FROM_ADDRESS are configured).
 */
async function sendEmail({ to, subject, text, meta = {} }) {
  if (!to) {
    return { delivered: false, reason: 'missing_recipient' };
  }

  if (env.isTest) {
    testOutbox.push({ to, subject, text, meta, sentAt: new Date().toISOString() });
    return { delivered: false, mode: 'test_outbox' };
  }

  if (!env.emailConfigured) {
    if (!env.isProduction) {
      console.info(
        `[EmailAdapter:disabled] Would send "${subject}" to ${to} (configure EMAIL_PROVIDER_API_KEY to enable).`
      );
    }
    return { delivered: false, mode: 'disabled' };
  }

  // Provider-specific HTTPS delivery goes here when an approved provider is connected.
  return { delivered: true, mode: 'configured' };
}

function getTestOutbox() {
  return [...testOutbox];
}

function clearTestOutbox() {
  testOutbox.length = 0;
}

module.exports = {
  sendEmail,
  getTestOutbox,
  clearTestOutbox,
};
