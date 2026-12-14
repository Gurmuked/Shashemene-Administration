const { z } = require('zod');
const { ALL_COMPLAINT_STATUSES, ALL_PRIORITIES } = require('../constants/domain');

const objectIdString = z.string().trim().regex(/^[0-9a-fA-F]{24}$/, 'Invalid identifier.');

const kebeleComplaintsQuerySchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    status: z.enum(ALL_COMPLAINT_STATUSES).optional(),
    priority: z.enum(ALL_PRIORITIES).optional(),
    categoryId: objectIdString.optional(),
    kebeleId: objectIdString.optional(),
    search: z.string().trim().max(100).optional(),
    sort: z.enum(['newest', 'oldest', 'priority']).optional().default('newest'),
  }),
};

const dateRangeQuerySchema = {
  query: z.object({
    from: z.string().trim().optional(),
    to: z.string().trim().optional(),
    kebeleId: objectIdString.optional(),
    format: z.enum(['json', 'csv']).optional().default('json'),
  }),
};

const createOfficerSchema = {
  body: z.object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email(),
    phone: z.string().trim().min(9).max(20).optional(),
    kebeleId: objectIdString.optional(),
    departmentId: objectIdString.optional(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .max(128)
      .refine(
        (v) => /[a-zA-Z]/.test(v) && /\d/.test(v),
        'Password must include letters and numbers.'
      ),
  }),
};

const updateOfficerSchema = {
  params: z.object({ id: objectIdString }),
  body: z.object({
    fullName: z.string().trim().min(2).max(120).optional(),
    departmentId: objectIdString.nullable().optional(),
    isActive: z.boolean().optional(),
  }),
};

const createKebeleDepartmentSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(120),
    code: z.string().trim().min(2).max(40).optional(),
    description: z.string().trim().max(1000).optional(),
    kebeleId: objectIdString.optional(),
    categoryIds: z.array(objectIdString).optional().default([]),
    contactDetails: z
      .object({
        phone: z.string().trim().max(30).optional(),
        email: z.string().trim().email().or(z.literal('')).optional(),
        officeLocation: z.string().trim().max(200).optional(),
      })
      .optional(),
  }),
};

const updateKebeleDepartmentSchema = {
  params: z.object({ id: objectIdString }),
  body: z.object({
    name: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().max(1000).optional(),
    categoryIds: z.array(objectIdString).optional(),
    isActive: z.boolean().optional(),
    contactDetails: z
      .object({
        phone: z.string().trim().max(30).optional(),
        email: z.string().trim().email().or(z.literal('')).optional(),
        officeLocation: z.string().trim().max(200).optional(),
      })
      .optional(),
  }),
};

module.exports = {
  kebeleComplaintsQuerySchema,
  dateRangeQuerySchema,
  createOfficerSchema,
  updateOfficerSchema,
  createKebeleDepartmentSchema,
  updateKebeleDepartmentSchema,
};
