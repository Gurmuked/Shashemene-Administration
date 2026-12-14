import { describe, it, expect } from 'vitest';
import request from 'supertest';
import express from 'express';
import { z } from 'zod';

import createApp from '../src/app.js';
import { validate } from '../src/middleware/validate.js';
import { notFoundHandler, errorHandler } from '../src/middleware/errorHandler.js';

describe('Phase 1 Foundation API', () => {
  const app = createApp();

  it('GET /api/v1/health returns standardized operational envelope', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.service).toBe('shashemene-sscrcms-api');
    expect(res.body.data.version).toBe('1.0.0');
    expect(res.body.data.database).toBeDefined();
    expect(res.body.data.integrations).toEqual({
      cloudinary: expect.any(String),
      email: expect.any(String),
      sms: expect.any(String),
    });
  });

  it('returns consistent 404 envelope for unknown endpoints', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'Route GET /api/v1/does-not-exist was not found.',
      },
    });
  });

  it('formats Zod validation failures consistently', async () => {
    const testApp = express();
    testApp.use(express.json());
    testApp.post(
      '/test-validate',
      validate({
        body: z.object({
          title: z.string().min(3),
        }),
      }),
      (_req, res) => res.json({ ok: true })
    );
    testApp.use(notFoundHandler);
    testApp.use(errorHandler);

    const res = await request(testApp)
      .post('/test-validate')
      .send({ title: 'ab' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details[0].path).toBe('title');
  });
});
