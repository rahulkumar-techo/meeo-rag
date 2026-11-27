import dotenv from 'dotenv';

dotenv.config();

const isTestEnv = process.env.NODE_ENV === 'test' || process.argv.includes('--test');

export const config = {
  projectName: process.env.PROJECT_NAME || 'Meeo RAG API',
  port: Number(process.env.PORT) || 8000,
  host: process.env.HOST || '0.0.0.0',
  apiPrefix: process.env.API_V1_STR || '/api/v1',
  storefrontUrl: (process.env.STOREFRONT_URL || 'http://localhost:3000').replace(/\/+$/, ''),
  geminiApiKey: process.env.GEMNIAPI_KEY || process.env.GEMINI_API_KEY || '',
  embeddingModel: process.env.EMBEDDING_MODEL || 'gemini-embedding-2',
  llmModel: process.env.LLM_MODEL || 'gemini-2.5-flash',
  databaseUrl: process.env.LOCALPGDB || process.env.PG_VECTORDB || '',
  sourceDatabaseUrl: process.env.DATABASE_URL || '',
  defaultTopK: Number(process.env.DEFAULT_TOP_K) || 4,
  chunkSize: 500,
  chunkOverlap: 50,
  batchSize: 10,
  syncDebounceMs: 2000,
  syncCronSchedule: process.env.SYNC_CRON_SCHEDULE || '*/15 * * * *',
  enableSyncCron: !isTestEnv && process.env.ENABLE_SYNC_CRON !== 'false',
};
