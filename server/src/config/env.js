const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');
const { z } = require('zod');

const serverEnvPath = path.resolve(__dirname, '../../.env');
const rootEnvPath = path.resolve(__dirname, '../../../.env');

if (fs.existsSync(serverEnvPath)) {
  dotenv.config({ path: serverEnvPath });
} else if (fs.existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath });
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  MONGODB_URI: z
    .string()
    .min(1)
    .default('mongodb://127.0.0.1:27017/shashemene_citizen_reporting'),
  ACCESS_TOKEN_SECRET: z.string().min(16).optional(),
  REFRESH_TOKEN_SECRET: z.string().min(16).optional(),
  ACCESS_TOKEN_EXPIRES_IN: z.string().default('15m'),
  REFRESH_TOKEN_EXPIRES_IN: z.string().default('7d'),
  COOKIE_SECURE: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  UPLOAD_DRIVER: z.enum(['auto', 'cloudinary', 'local']).default('auto'),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),
  MAX_UPLOAD_FILE_SIZE_MB: z.coerce.number().int().min(1).max(25).default(5),
  MAX_UPLOAD_FILES_PER_COMPLAINT: z.coerce.number().int().min(1).max(10).default(5),
  EMAIL_PROVIDER_API_KEY: z.string().optional().default(''),
  EMAIL_FROM_ADDRESS: z.string().optional().default(''),
  SMS_PROVIDER_API_KEY: z.string().optional().default(''),
  SMS_SENDER_ID: z.string().optional().default(''),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).default(15 * 60 * 1000),
  RATE_LIMIT_AUTH_MAX: z.coerce.number().int().min(1).default(20),
  RATE_LIMIT_TRACKING_MAX: z.coerce.number().int().min(1).default(30),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const data = parsed.data;

if (data.NODE_ENV === 'production') {
  if (!data.ACCESS_TOKEN_SECRET || !data.REFRESH_TOKEN_SECRET) {
    console.error(
      'ACCESS_TOKEN_SECRET and REFRESH_TOKEN_SECRET must be set in production.'
    );
    process.exit(1);
  }
}

const env = {
  ...data,
  ACCESS_TOKEN_SECRET:
    data.ACCESS_TOKEN_SECRET || 'dev-only-access-secret-change-before-production',
  REFRESH_TOKEN_SECRET:
    data.REFRESH_TOKEN_SECRET || 'dev-only-refresh-secret-change-before-production',
  isProduction: data.NODE_ENV === 'production',
  isTest: data.NODE_ENV === 'test',
  cloudinaryConfigured: Boolean(
    data.CLOUDINARY_CLOUD_NAME && data.CLOUDINARY_API_KEY && data.CLOUDINARY_API_SECRET
  ),
  emailConfigured: Boolean(data.EMAIL_PROVIDER_API_KEY && data.EMAIL_FROM_ADDRESS),
  smsConfigured: Boolean(data.SMS_PROVIDER_API_KEY && data.SMS_SENDER_ID),
};

module.exports = env;
