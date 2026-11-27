import { buildApp } from './app.js';
import { config } from './config/env.js';
import { initDatabaseSchema } from './database/schema.js';
import { registerSyncCron } from './modules/rag/index.js';

const app = buildApp();

async function start() {
  try {
    // 1. Initialize PostgreSQL schema and pgvector index
    try {
      await initDatabaseSchema();
      app.log.info('PostgreSQL schema and pgvector HNSW index initialized.');
    } catch (dbError: any) {
      app.log.warn({ err: dbError?.message }, 'PostgreSQL notice: Connection failed. Check database credentials in .env.');
    }

    // 2. Register background periodic database incremental ingestion cron job
    registerSyncCron(app);

    // 3. Start HTTP server
    await app.listen({ port: config.port, host: config.host });
    app.log.info(`Server listening on http://${config.host}:${config.port}`);
  } catch (err) {
    app.log.error(err, 'Server startup failed');
    process.exit(1);
  }
}

start();
