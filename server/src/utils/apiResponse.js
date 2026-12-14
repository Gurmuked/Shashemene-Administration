/**
 * Send standardized API success envelope matching SRS Section 10.5.
 */
function sendSuccess(res, { statusCode = 200, message = 'OK', data = null, meta = undefined } = {}) {
  const payload = {
    success: true,
    message,
    data,
  };
  if (meta !== undefined) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
}

module.exports = {
  sendSuccess,
};
