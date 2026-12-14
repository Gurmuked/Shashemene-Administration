import { describe, it, expect } from 'vitest';
import {
  ALLOWED_STATUS_TRANSITIONS,
  COMPLAINT_STATUSES,
  ROLES,
} from '../src/constants/domain.js';
import {
  generateComplaintNumber,
  hashToken,
  signAccessToken,
  verifyAccessToken,
} from '../src/services/tokenService.js';
import { parsePagination, buildPaginationMeta } from '../src/utils/pagination.js';
import { detectImageTypeFromBuffer } from '../src/services/storageService.js';
import { sanitizeMetadata } from '../src/services/auditService.js';
import { buildComplaintsCsv } from '../src/services/analyticsService.js';

describe('Phase 7 Unit Tests (Domain, Tokens, Security Helpers & CSV)', () => {
  it('generates non-guessable unique-format complaint numbers and hashes tokens deterministically', () => {
    const ref1 = generateComplaintNumber(2026);
    const ref2 = generateComplaintNumber(2026);
    expect(ref1).toMatch(/^SHS-2026-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/);
    expect(ref2).toMatch(/^SHS-2026-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/);
    expect(ref1).not.toBe(ref2);

    const h1 = hashToken('sample-secret-token');
    const h2 = hashToken('sample-secret-token');
    expect(h1).toHaveLength(64);
    expect(h1).toBe(h2);
  });

  it('signs and verifies JWT access tokens with user sub and role', () => {
    const token = signAccessToken({ _id: '65f000000000000000000001', role: ROLES.CITIZEN });
    const decoded = verifyAccessToken(token);
    expect(decoded.sub).toBe('65f000000000000000000001');
    expect(decoded.role).toBe('citizen');
  });

  it('enforces pagination bounds and computes accurate metadata', () => {
    expect(parsePagination({ page: '-3', limit: '500' })).toEqual({
      page: 1,
      limit: 100,
      skip: 0,
    });
    expect(parsePagination({ page: '3', limit: '15' })).toEqual({
      page: 3,
      limit: 15,
      skip: 30,
    });
    expect(buildPaginationMeta({ page: 2, limit: 10, total: 25 })).toEqual({
      page: 2,
      limit: 10,
      total: 25,
      totalPages: 3,
      hasNextPage: true,
      hasPrevPage: true,
    });
  });

  it('validates JPEG, PNG, and WEBP magic bytes and rejects non-images', () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const webp = Buffer.from('RIFF1234WEBP', 'ascii');
    const fake = Buffer.from('<html><script>alert(1)</script></html>', 'ascii');

    expect(detectImageTypeFromBuffer(jpeg)).toBe('image/jpeg');
    expect(detectImageTypeFromBuffer(png)).toBe('image/png');
    expect(detectImageTypeFromBuffer(webp)).toBe('image/webp');
    expect(detectImageTypeFromBuffer(fake)).toBeNull();
  });

  it('strips sensitive fields from audit metadata and escapes CSV formula prefixes', () => {
    const clean = sanitizeMetadata({
      kebeleCode: 'KEBELE-01',
      password: 'secret',
      nested: { accessToken: 'jwt-secret', reason: 'Valid note' },
    });
    expect(clean).toEqual({
      kebeleCode: 'KEBELE-01',
      nested: { reason: 'Valid note' },
    });

    const csv = buildComplaintsCsv([
      {
        complaintNumber: 'SHS-2026-ABC123',
        title: '=CMD("calc")',
        categoryId: { name: 'Roads' },
        kebeleId: { name: 'Kebele 01' },
        priority: 'high',
        status: 'submitted',
        createdAt: new Date('2026-12-14T10:00:00.000Z'),
      },
    ]);
    expect(csv).toContain("'=CMD");
  });

  it('defines valid complaint status transitions cleanly', () => {
    expect(ALLOWED_STATUS_TRANSITIONS[COMPLAINT_STATUSES.SUBMITTED]).toContain(
      COMPLAINT_STATUSES.ACCEPTED
    );
    expect(ALLOWED_STATUS_TRANSITIONS[COMPLAINT_STATUSES.SUBMITTED]).not.toContain(
      COMPLAINT_STATUSES.CLOSED
    );
  });
});
