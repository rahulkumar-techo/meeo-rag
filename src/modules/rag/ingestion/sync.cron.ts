import { FastifyInstance } from 'fastify';
import cron, { ScheduledTask } from 'node-cron';
import { config } from '../../../config/env.js';
import { syncProductsFromDatabase } from './db-sync.js';

let cronTask: ScheduledTask | null = null;
let isSyncRunning = false;

// Setup periodic incremental database ingestion cron job with structured Fastify logging
export function registerSyncCron(fastify: FastifyInstance): void {
  if (!config.enableSyncCron) {
    fastify.log.info('[CRON] Database sync cron job is disabled via configuration.');
    return;
  }

  if (!cron.validate(config.syncCronSchedule)) {
    fastify.log.error(
      { schedule: config.syncCronSchedule },
      '[CRON] Invalid cron expression for sync schedule. Ingestion cron not started.'
    );
    return;
  }

  cronTask = cron.schedule(config.syncCronSchedule, async () => {
    // Prevent overlapping execution if previous sync is still running
    if (isSyncRunning) {
      fastify.log.warn(
        '[CRON] Previous database sync job is still running. Skipping this scheduled tick.'
      );
      return;
    }

    isSyncRunning = true;
    fastify.log.info('[CRON] ⏱️  Starting scheduled database incremental ingestion...');

    try {
      const result = await syncProductsFromDatabase(50);
      fastify.log.info(
        {
          totalProcessed: result.totalProcessed,
          synced: result.synced,
          skipped: result.skipped,
          durationMs: result.durationMs,
          lastWatermark: result.lastSyncedAt,
        },
        `[CRON] ✅ Ingestion completed: ${result.synced} vectors added, ${result.skipped} skipped (unchanged) in ${result.durationMs}ms`
      );
    } catch (err: any) {
      fastify.log.error(
        { err: err?.message || err },
        '[CRON] ❌ Scheduled database ingestion encountered an error'
      );
    } finally {
      isSyncRunning = false;
    }
  });

  fastify.log.info(
    { schedule: config.syncCronSchedule },
    `[CRON] 🚀 Database ingestion cron job scheduled successfully (${config.syncCronSchedule})`
  );

  // Clean up cron task when Fastify closes to prevent hanging processes
  try {
    fastify.addHook('onClose', (_instance, done) => {
      if (cronTask) {
        cronTask.stop();
        fastify.log.info('[CRON] Scheduled database ingestion task stopped.');
      }
      done();
    });
  } catch {
    process.once('SIGINT', () => cronTask?.stop());
    process.once('SIGTERM', () => cronTask?.stop());
  }
}
