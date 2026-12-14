const { ZodError } = require('zod');
const multer = require('multer');
const AppError = require('../utils/AppError');
const env = require('../config/env');

function notFoundHandler(req, _res, next) {
  next(
    new AppError(
      `Route ${req.method} ${req.originalUrl} was not found.`,
      404,
      'NOT_FOUND'
    )
  );
}

function formatZodDetails(error) {
  return error.issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));
}

function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.message || 'An unexpected error occurred.';
  let details = err.details;

  if (err instanceof ZodError || (err?.name === 'ZodError' && Array.isArray(err.issues))) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Please check the required fields.';
    details = formatZodDetails(err);
  } else if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Malformed JSON request body.';
  } else if (err instanceof multer.MulterError || err?.name === 'MulterError') {
    statusCode = 400;
    code = 'UPLOAD_ERROR';
    message =
      err.code === 'LIMIT_FILE_SIZE'
        ? `Uploaded file exceeds the ${env.MAX_UPLOAD_FILE_SIZE_MB}MB size limit.`
        : err.message;
  } else if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Please check the required fields.';
    details = Object.values(err.errors).map((fieldErr) => ({
      path: fieldErr.path,
      message: fieldErr.message,
    }));
  } else if (err.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_ID';
    message = `Invalid identifier supplied for ${err.path || 'parameter'}.`;
  } else if (err.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_RECORD';
    const fields = Object.keys(err.keyPattern || {});
    message =
      fields.length > 0
        ? `A record with this ${fields.join(', ')} already exists.`
        : 'Duplicate record already exists.';
  } else if (!(err instanceof AppError) && statusCode === 500) {
    if (env.isProduction) {
      message = 'Internal server error.';
    }
  }

  if (!env.isTest && statusCode >= 500) {
    console.error('[ErrorHandler]', err);
  }

  const errorPayload = {
    code,
    message,
  };
  if (details !== undefined) {
    errorPayload.details = details;
  }

  return res.status(statusCode).json({
    success: false,
    error: errorPayload,
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
