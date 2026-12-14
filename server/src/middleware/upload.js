const multer = require('multer');
const env = require('../config/env');
const AppError = require('../utils/AppError');

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.MAX_UPLOAD_FILE_SIZE_MB * 1024 * 1024,
    files: env.MAX_UPLOAD_FILES_PER_COMPLAINT,
  },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      return cb(
        new AppError(
          'Only JPEG, PNG, and WEBP image attachments are permitted.',
          400,
          'UNSUPPORTED_FILE_TYPE'
        )
      );
    }
    return cb(null, true);
  },
});

function handleComplaintUpload(req, res, next) {
  const contentType = req.headers['content-type'] || '';
  if (!contentType.includes('multipart/form-data')) {
    return next();
  }
  return upload.array('attachments', env.MAX_UPLOAD_FILES_PER_COMPLAINT)(
    req,
    res,
    next
  );
}

module.exports = {
  handleComplaintUpload,
};
