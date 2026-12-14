const { z } = require('zod');
const {
  ALL_COMPLAINT_STATUSES,
  ALL_PRIORITIES,
  ALL_ROLES,
} = require('../constants/domain');

const objectIdString = z.string().trim().regex(/^[0-9a-fA-F]{24}$/, 'Invalid identifier.');

const cityComplaintsQuerySchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    kebeleId: objectIdString.optional(),
    categoryId: objectIdString.optional(),
    departmentId: objectIdString.optional(),
    status: z.enum(ALL_COMPLAINT_STATUSES).optional(),
    priority: z.enum(ALL_PRIORITIES).optional(),
    search: z.string().trim().max(100).optional(),
  }),
};

const coordinateEscalationSchema = {
  params: z.object({ id: objectIdString }),
  body: z.object({
    action: z.enum([
      'return_to_kebele',
      'assign_city_department',
      'resolve',
      'reject',
    ]),
    comment: z.string().trim().max(2000).optional(),
    departmentId: objectIdString.optional(),
    assignedTo: objectIdString.optional(),
  }),
};

const createKebeleSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(120),
    code: z.string().trim().min(2).max(40),
    description: z.string().trim().max(1000).optional().default(''),
    isActive: z.boolean().optional().default(true),
  }),
};

const updateKebeleSchema = {
  params: z.object({ id: objectIdString }),
  body: z.object({
    name: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().max(1000).optional(),
    isActive: z.boolean().optional(),
    adminUserIds: z.array(objectIdString).optional(),
  }),
};

const createCityDepartmentSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(120),
    code: z.string().trim().min(2).max(40).optional(),
    description: z.string().trim().max(1000).optional().default(''),
    scope: z.enum(['city', 'kebele']).optional().default('city'),
    kebeleId: objectIdString.nullable().optional(),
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

const updateCityDepartmentSchema = {
  params: z.object({ id: objectIdString }),
  body: z.object({
    name: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().max(1000).optional(),
    scope: z.enum(['city', 'kebele']).optional(),
    kebeleId: objectIdString.nullable().optional(),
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

const createCategorySchema = {
  body: z.object({
    name: z.string().trim().min(2).max(100),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and hyphens.')
      .min(2)
      .max(80),
    description: z.string().trim().max(500).optional().default(''),
    examples: z.string().trim().max(500).optional().default(''),
    defaultPriority: z.enum(ALL_PRIORITIES).optional().default('medium'),
    routingGuidance: z.string().trim().max(500).optional().default(''),
  }),
};

const updateCategorySchema = {
  params: z.object({ id: objectIdString }),
  body: z.object({
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().max(500).optional(),
    examples: z.string().trim().max(500).optional(),
    defaultPriority: z.enum(ALL_PRIORITIES).optional(),
    routingGuidance: z.string().trim().max(500).optional(),
    isActive: z.boolean().optional(),
  }),
};

const listUsersQuerySchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    role: z.enum(ALL_ROLES).optional(),
    kebeleId: objectIdString.optional(),
    isActive: z.enum(['true', 'false']).optional(),
    search: z.string().trim().max(100).optional(),
  }),
};

const createAdminUserSchema = {
  body: z.object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email(),
    phone: z.string().trim().min(9).max(20).optional(),
    role: z.enum(ALL_ROLES),
    kebeleId: objectIdString.nullable().optional(),
    kebeleIds: z.array(objectIdString).optional(),
    departmentId: objectIdString.nullable().optional(),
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

const updateUserRoleScopeSchema = {
  params: z.object({ id: objectIdString }),
  body: z.object({
    role: z.enum(ALL_ROLES).optional(),
    kebeleId: objectIdString.nullable().optional(),
    kebeleIds: z.array(objectIdString).optional(),
    departmentId: objectIdString.nullable().optional(),
    isActive: z.boolean().optional(),
  }),
};

const createAnnouncementSchema = {
  body: z.object({
    title: z.string().trim().min(3).max(180),
    body: z.string().trim().min(5).max(4000),
    audienceType: z
      .enum(['public', 'citizens', 'kebele_staff', 'all_staff'])
      .default('public'),
    kebeleIds: z.array(objectIdString).optional().default([]),
    startAt: z.string().datetime().optional(),
    endAt: z.string().datetime().nullable().optional(),
    isActive: z.boolean().optional().default(true),
  }),
};

const updateAnnouncementSchema = {
  params: z.object({ id: objectIdString }),
  body: z.object({
    title: z.string().trim().min(3).max(180).optional(),
    body: z.string().trim().min(5).max(4000).optional(),
    audienceType: z
      .enum(['public', 'citizens', 'kebele_staff', 'all_staff'])
      .optional(),
    kebeleIds: z.array(objectIdString).optional(),
    endAt: z.string().datetime().nullable().optional(),
    isActive: z.boolean().optional(),
  }),
};

const updateSettingSchema = {
  params: z.object({
    key: z.string().trim().min(2).max(100),
  }),
  body: z.object({
    value: z.union([z.string(), z.number(), z.boolean(), z.record(z.unknown())]),
    description: z.string().trim().max(500).optional(),
  }),
};

module.exports = {
  cityComplaintsQuerySchema,
  coordinateEscalationSchema,
  createKebeleSchema,
  updateKebeleSchema,
  createCityDepartmentSchema,
  updateCityDepartmentSchema,
  createCategorySchema,
  updateCategorySchema,
  listUsersQuerySchema,
  createAdminUserSchema,
  updateUserRoleScopeSchema,
  createAnnouncementSchema,
  updateAnnouncementSchema,
  updateSettingSchema,
};
