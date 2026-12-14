const { z } = require('zod');
const { SUPPORTED_LOCALES } = require('../constants/domain');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const registerSchema = {
  body: z
    .object({
      fullName: z.string().trim().min(2, 'Full name is required.').max(120),
      email: z.string().trim().email('Invalid email address.').optional(),
      phone: z
        .string()
        .trim()
        .min(9, 'Phone number is too short.')
        .max(20)
        .optional(),
      kebeleId: z
        .string()
        .trim()
        .regex(objectIdRegex, 'Invalid Kebele ID.')
        .optional(),
      kebeleCode: z.string().trim().min(2).max(40).optional(),
      password: z
        .string()
        .min(8, 'Password must be at least 8 characters.')
        .max(128)
        .refine(
          (val) => /[a-zA-Z]/.test(val) && /\d/.test(val),
          'Password must contain at least one letter and one number.'
        ),
      preferredLanguage: z.enum(SUPPORTED_LOCALES).optional(),
    })
    .refine((data) => Boolean(data.email || data.phone), {
      message: 'Either an email address or phone number is required.',
      path: ['email'],
    })
    .refine((data) => Boolean(data.kebeleId || data.kebeleCode), {
      message: 'Please select a Kebele.',
      path: ['kebeleId'],
    }),
};

const loginSchema = {
  body: z.object({
    identifier: z.string().trim().min(3, 'Email or phone number is required.'),
    password: z.string().min(1, 'Password is required.'),
  }),
};

const forgotPasswordSchema = {
  body: z.object({
    identifier: z.string().trim().min(3, 'Email or phone number is required.'),
  }),
};

const resetPasswordSchema = {
  body: z.object({
    token: z.string().trim().min(16, 'Reset token is invalid or incomplete.'),
    newPassword: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .max(128)
      .refine(
        (val) => /[a-zA-Z]/.test(val) && /\d/.test(val),
        'Password must contain at least one letter and one number.'
      ),
  }),
};

const updateProfileSchema = {
  body: z.object({
    fullName: z.string().trim().min(2).max(120).optional(),
    email: z.string().trim().email('Invalid email address.').optional(),
    phone: z.string().trim().min(9).max(20).optional(),
    preferredLanguage: z.enum(SUPPORTED_LOCALES).optional(),
    kebeleId: z.string().trim().regex(objectIdRegex).optional(),
    kebeleCode: z.string().trim().min(2).max(40).optional(),
  }),
};

const changePasswordSchema = {
  body: z.object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters.')
      .max(128)
      .refine(
        (val) => /[a-zA-Z]/.test(val) && /\d/.test(val),
        'New password must contain at least one letter and one number.'
      ),
  }),
};

module.exports = {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  updateProfileSchema,
  changePasswordSchema,
};
