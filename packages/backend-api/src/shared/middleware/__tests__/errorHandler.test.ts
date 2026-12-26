import { describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import { asyncHandler } from '../asyncHandler';
import { errorHandler } from '../errorHandler';

function createTestApp() {
  const app = express();
  app.use(express.json());
  app.get(
    '/fails',
    asyncHandler(async () => {
      throw new Error('secret database detail');
    }),
  );
  app.post('/echo', (_req, res) => {
    res.json({ ok: true });
  });
  app.use(errorHandler);
  return app;
}

describe('asyncHandler and errorHandler', () => {
  it('returns 500 JSON without leaking the error when an async route fails', async () => {
    const res = await request(createTestApp()).get('/fails');
    expect(res.status).toBe(500);
    expect(res.body.error).toBe('InternalServerError');
    expect(JSON.stringify(res.body)).not.toContain('secret database detail');
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await request(createTestApp())
      .post('/echo')
      .set('Content-Type', 'application/json')
      .send('{bad');
    expect(res.status).toBe(400);
  });
});
