import assert from 'node:assert';
import test, { describe } from 'node:test';
import Fastify from 'fastify';
import { registerSyncCron } from '../src/modules/rag/ingestion/sync.cron.js';

describe('Database Ingestion Cron Job Tests', () => {
  test('registerSyncCron attaches clean onClose hook without errors', async () => {
    const app = Fastify({ logger: false });
    registerSyncCron(app);
    await app.ready();
    await app.close();
    assert.ok(true, 'Fastify started and closed cleanly with cron task hook');
  });
});
