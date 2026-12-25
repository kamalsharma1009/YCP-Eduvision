import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';

test('Assignment routes reject unauthenticated requests with 401', async () => {
  const endpoints = ['/api/assignments', '/api/assignments/submissions'];
  for (const url of endpoints) {
    const res = await request(app).get(url);
    assert.equal(res.status, 401, `Expected 401 for ${url}`);
  }
});

test('POST /api/assignments rejects unauthenticated creation with 401', async () => {
  const res = await request(app).post('/api/assignments').send({ title: 'Test' });
  assert.equal(res.status, 401);
});

test('POST /api/assignments/:id/submit rejects unauthenticated upload with 401', async () => {
  const res = await request(app).post('/api/assignments/abc/submit');
  assert.equal(res.status, 401);
});
