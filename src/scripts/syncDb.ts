import { initDatabaseSchema } from '../database/schema.js';
import { dbPool } from '../database/client.js';
import { syncProductsFromDatabase } from '../modules/rag/index.js';

async function main() {
  console.log('🔄 Initializing database schema and watermark tables...');
  await initDatabaseSchema();

  console.log('🚀 Running incremental PostgreSQL synchronization (ecom -> meeo_ragdb)...');
  const result = await syncProductsFromDatabase(50);

  console.log('✅ Synchronization completed:');
  console.log(`   - Total Processed: ${result.totalProcessed}`);
  console.log(`   - Vectors Ingested: ${result.synced}`);
  console.log(`   - Skipped (Unchanged): ${result.skipped}`);
  console.log(`   - Duration: ${result.durationMs}ms`);
  console.log(`   - Last Watermark: ${result.lastSyncedAt}`);

  await dbPool.end();
}

main().catch((err) => {
  console.error('❌ Sync failed:', err);
  process.exit(1);
});
