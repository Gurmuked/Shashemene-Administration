const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const { v2: cloudinary } = require('cloudinary');
const env = require('../config/env');
const AppError = require('../utils/AppError');

const LOCAL_UPLOAD_ROOT = path.resolve(__dirname, '../../uploads/complaints');

const ALLOWED_IMAGE_TYPES = {
  'image/jpeg': { ext: 'jpg' },
  'image/png': { ext: 'png' },
  'image/webp': { ext: 'webp' },
};

if (env.cloudinaryConfigured) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

function detectImageTypeFromBuffer(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }
  // WEBP: "RIFF" .... "WEBP"
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}

function validateImageFile(file) {
  if (!file || !Buffer.isBuffer(file.buffer)) {
    throw new AppError('Invalid uploaded file payload.', 400, 'INVALID_UPLOAD');
  }

  const maxBytes = env.MAX_UPLOAD_FILE_SIZE_MB * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new AppError(
      `File exceeds maximum size of ${env.MAX_UPLOAD_FILE_SIZE_MB}MB.`,
      400,
      'UPLOAD_TOO_LARGE'
    );
  }

  if (!ALLOWED_IMAGE_TYPES[file.mimetype]) {
    throw new AppError(
      'Only JPEG, PNG, and WEBP image attachments are permitted.',
      400,
      'UNSUPPORTED_FILE_TYPE'
    );
  }

  const detectedMime = detectImageTypeFromBuffer(file.buffer);
  if (!detectedMime || detectedMime !== file.mimetype) {
    throw new AppError(
      'Uploaded file signature does not match an allowed image format.',
      400,
      'INVALID_FILE_SIGNATURE'
    );
  }

  return ALLOWED_IMAGE_TYPES[detectedMime].ext;
}

function shouldUseCloudinary() {
  if (env.UPLOAD_DRIVER === 'local') return false;
  if (env.UPLOAD_DRIVER === 'cloudinary') {
    if (!env.cloudinaryConfigured) {
      throw new AppError(
        'Cloudinary upload driver requested, but Cloudinary credentials are missing.',
        500,
        'STORAGE_MISCONFIGURED'
      );
    }
    return true;
  }
  return env.cloudinaryConfigured;
}

async function uploadToLocal(file, ext) {
  await fs.mkdir(LOCAL_UPLOAD_ROOT, { recursive: true });
  const storageKey = `${crypto.randomUUID()}.${ext}`;
  const fullPath = path.resolve(LOCAL_UPLOAD_ROOT, storageKey);
  await fs.writeFile(fullPath, file.buffer);

  return {
    storageKey,
    url: '',
    originalName: path.basename(file.originalname || `attachment.${ext}`).slice(0, 255),
    mimeType: file.mimetype,
    sizeBytes: file.size,
    provider: 'local',
  };
}

function uploadToCloudinary(file, ext) {
  const publicId = `sscrcms/complaints/${crypto.randomUUID()}`;
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        public_id: publicId,
        resource_type: 'image',
        type: 'authenticated',
        format: ext,
      },
      (err, result) => {
        if (err || !result) {
          return reject(
            new AppError(
              'Image upload to cloud storage failed. Please try again.',
              502,
              'STORAGE_UPLOAD_FAILED'
            )
          );
        }
        return resolve({
          storageKey: result.public_id,
          url: '',
          originalName: path
            .basename(file.originalname || `attachment.${ext}`)
            .slice(0, 255),
          mimeType: file.mimetype,
          sizeBytes: file.size,
          provider: 'cloudinary',
        });
      }
    );
    stream.end(file.buffer);
  });
}

async function uploadComplaintAttachment(file, uploadedBy) {
  const ext = validateImageFile(file);
  const stored = shouldUseCloudinary()
    ? await uploadToCloudinary(file, ext)
    : await uploadToLocal(file, ext);

  return {
    ...stored,
    uploadedBy,
    uploadedAt: new Date(),
  };
}

async function resolveAttachmentDownload(attachment) {
  if (!attachment) {
    throw new AppError('Attachment not found.', 404, 'ATTACHMENT_NOT_FOUND');
  }

  if (attachment.provider === 'cloudinary') {
    if (!env.cloudinaryConfigured) {
      throw new AppError(
        'Cloud storage credentials are not configured.',
        500,
        'STORAGE_MISCONFIGURED'
      );
    }
    const expiresAt = Math.floor(Date.now() / 1000) + 300;
    const ext = ALLOWED_IMAGE_TYPES[attachment.mimeType]?.ext || 'jpg';
    const signedUrl = cloudinary.utils.private_download_url(
      attachment.storageKey,
      ext,
      {
        resource_type: 'image',
        type: 'authenticated',
        expires_at: expiresAt,
      }
    );
    return { type: 'redirect', url: signedUrl };
  }

  const safeKey = path.basename(attachment.storageKey);
  const fullPath = path.resolve(LOCAL_UPLOAD_ROOT, safeKey);
  try {
    await fs.access(fullPath);
  } catch {
    throw new AppError('Attachment file could not be found.', 404, 'ATTACHMENT_NOT_FOUND');
  }

  return {
    type: 'local',
    filePath: fullPath,
    mimeType: attachment.mimeType,
    originalName: attachment.originalName,
  };
}

module.exports = {
  uploadComplaintAttachment,
  resolveAttachmentDownload,
  detectImageTypeFromBuffer,
  LOCAL_UPLOAD_ROOT,
};
