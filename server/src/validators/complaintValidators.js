const { z } = require('zod');
const { ALL_COMPLAINT_STATUSES, ALL_PRIORITIES } = require('../constants/domain');

const objectIdString = z.string().trim().regex(/^[0-9a-fA-F]{24}$/, 'Invalid identifier.');

function parseJsonIfString(val) {
  if (val === undefined || val === null || val === '') return undefined;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return val;
    }
  }
  return val;
}

const geoPointSchema = z.preprocess(
  parseJsonIfString,
  z
    .object({
      type: z.literal('Point'),
      coordinates: z.tuple([
        z.coerce.number().min(-180).max(180),
        z.coerce.number().min(-90).max(90),
      ]),
    })
    .optional()
);

const createComplaintSchema = {
  body: z.object({
    title: z.string().trim().min(5, 'Title must be at least 5 characters.').max(200),
    description: z
      .string()
      .trim()
      .min(10, 'Description must be at least 10 characters.')
      .max(5000),
    categoryId: objectIdString,
    kebeleId: objectIdString,
    address: z
      .string()
      .trim()
      .min(3, 'Written neighborhood or address is required.')
      .max(300),
    priority: z.enum(ALL_PRIORITIES).optional(),
    location: geoPointSchema,
  }),
};

const listComplaintsSchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    status: z.enum(ALL_COMPLAINT_STATUSES).optional(),
    priority: z.enum(ALL_PRIORITIES).optional(),
    categoryId: objectIdString.optional(),
    kebeleId: objectIdString.optional(),
    search: z.string().trim().max(100).optional(),
  }),
};

const complaintIdParamSchema = {
  params: z.object({
    id: objectIdString,
  }),
};

const attachmentParamSchema = {
  params: z.object({
    id: objectIdString,
    attachmentId: objectIdString,
  }),
};

const trackReferenceSchema = {
  params: z.object({
    reference: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^SHS-\d{4}-[A-Z0-9]{4,16}$/, 'Invalid complaint reference format.'),
  }),
};

const citizenUpdateComplaintSchema = {
  params: z.object({
    id: objectIdString,
  }),
  body: z.object({
    description: z.string().trim().min(10).max(5000).optional(),
    address: z.string().trim().min(3).max(300).optional(),
    location: geoPointSchema,
    comment: z.string().trim().min(3).max(2000).optional(),
  }),
};

const feedbackSchema = {
  params: z.object({
    id: objectIdString,
  }),
  body: z.object({
    rating: z.coerce.number().int().min(1).max(5),
    resolutionConfirmed: z.boolean(),
    comment: z.string().trim().max(2000).optional().default(''),
  }),
};

const reopenSchema = {
  params: z.object({
    id: objectIdString,
  }),
  body: z.object({
    reason: z
      .string()
      .trim()
      .min(10, 'Please explain why the issue should be reopened (at least 10 characters).')
      .max(1000),
  }),
};

const reviewComplaintSchema = {
  params: z.object({
    id: objectIdString,
  }),
  body: z.object({
    decision: z.enum([
      'under_review',
      'accept',
      'request_info',
      'reject',
      'duplicate',
      'approve_reopen',
      'decline_reopen',
    ]),
    comment: z.string().trim().max(2000).optional(),
    reason: z.string().trim().max(1000).optional(),
    duplicateOfComplaintId: objectIdString.optional(),
    duplicateComplaintNumber: z.string().trim().max(40).optional(),
  }),
};

const assignComplaintSchema = {
  params: z.object({
    id: objectIdString,
  }),
  body: z
    .object({
      departmentId: objectIdString.optional(),
      assignedTo: objectIdString.optional(),
      notes: z.string().trim().max(1000).optional(),
    })
    .refine((data) => Boolean(data.departmentId || data.assignedTo), {
      message: 'Either departmentId or assignedTo must be provided.',
      path: ['departmentId'],
    }),
};

const statusUpdateSchema = {
  params: z.object({
    id: objectIdString,
  }),
  body: z.object({
    status: z.enum(ALL_COMPLAINT_STATUSES).optional(),
    comment: z.string().trim().max(2000).optional().default(''),
    isInternal: z
      .union([z.boolean(), z.enum(['true', 'false'])])
      .optional()
      .transform((v) => v === true || v === 'true'),
    recommendResolution: z
      .union([z.boolean(), z.enum(['true', 'false'])])
      .optional()
      .transform((v) => v === true || v === 'true'),
    requestEscalation: z
      .union([z.boolean(), z.enum(['true', 'false'])])
      .optional()
      .transform((v) => v === true || v === 'true'),
  }),
};

const escalateComplaintSchema = {
  params: z.object({
    id: objectIdString,
  }),
  body: z.object({
    reason: z
      .string()
      .trim()
      .min(5, 'Provide a clear escalation reason (at least 5 characters).')
      .max(1000),
    isInternal: z.boolean().optional().default(false),
  }),
};

module.exports = {
  createComplaintSchema,
  listComplaintsSchema,
  complaintIdParamSchema,
  attachmentParamSchema,
  trackReferenceSchema,
  citizenUpdateComplaintSchema,
  feedbackSchema,
  reopenSchema,
  reviewComplaintSchema,
  assignComplaintSchema,
  statusUpdateSchema,
  escalateComplaintSchema,
};
