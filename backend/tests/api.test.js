import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { env } from '../src/config/env.js';

test('GET /api/health returns 200 ok', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
  assert.equal(res.body.service, 'ycp-eduvision-backend');
});

test('Protected routes reject unauthenticated requests with 401', async () => {
  const endpoints = [
    '/api/auth/me',
    '/api/college/subjects',
    '/api/evaluations/assessments',
    '/api/coding/exams',
    '/api/marketplace/listings',
    '/api/admin/overview',
  ];

  for (const url of endpoints) {
    const res = await request(app).get(url);
    assert.equal(res.status, 401, `Expected 401 for ${url}, got ${res.status}`);
  }
});

test('POST /api/auth/login validates email & password payload', async () => {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: 'not-an-email', password: '' });
  assert.equal(res.status, 400);
  assert.equal(res.body.error, 'Validation failed');
});

test('POST /api/auth/register rejects short passwords', async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ email: 'student@example.com', password: '123', fullName: 'Test Student' });
  assert.equal(res.status, 400);
  assert.equal(res.body.error, 'Validation failed');
});

test('Invalid JWT token returns 401', async () => {
  const res = await request(app)
    .get('/api/auth/me')
    .set('Authorization', 'Bearer invalid.jwt.token');
  assert.equal(res.status, 401);
});

test('Expired JWT token returns 401 with TOKEN_EXPIRED code', async () => {
  const expiredToken = jwt.sign({ sub: 'user-1', role: 'STUDENT' }, env.jwtAccessSecret, {
    expiresIn: '-10s',
  });
  const res = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${expiredToken}`);
  assert.equal(res.status, 401);
  assert.equal(res.body.code, 'TOKEN_EXPIRED');
});
