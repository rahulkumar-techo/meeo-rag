import assert from 'node:assert';
import test from 'node:test';
import { buildApp } from '../src/app.js';

test('Health and Client endpoints', async (t) => {
  const app = buildApp();

  await t.test('GET / returns 200 and renders HTML client', async () => {
    const res = await app.inject({ method: 'GET', url: '/' });
    assert.strictEqual(res.statusCode, 200);
    assert.ok(res.headers['content-type']?.includes('text/html'));
    assert.ok(res.body.includes('Meeo RAG API'));
  });

  await t.test('GET /health returns 200 ok', async () => {
    const res = await app.inject({ method: 'GET', url: '/health' });
    assert.strictEqual(res.statusCode, 200);
    const body = JSON.parse(res.body);
    assert.strictEqual(body.status, 'ok');
  });

  await t.test('GET /api/v1/health returns 200 ok', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/health' });
    assert.strictEqual(res.statusCode, 200);
    const body = JSON.parse(res.body);
    assert.strictEqual(body.status, 'ok');
  });
});
