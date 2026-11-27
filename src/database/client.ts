import pg from 'pg';
import { config } from '../config/env.js';

// Target Vector Database Pool (meeo_ragdb)
export const dbPool = new pg.Pool({
  connectionString: config.databaseUrl,
  max: 10,
  idleTimeoutMillis: 30000,
});

// Single-use direct client for source e-commerce database (Create -> Use -> Clean up)
export function createSourceClient(): pg.Client {
  return new pg.Client({
    connectionString: config.sourceDatabaseUrl || config.databaseUrl,
  });
}

// Single-use direct client for target vector database
export function createDirectClient(connectionString = config.databaseUrl): pg.Client {
  return new pg.Client({ connectionString });
}

// Helper to execute single-use query with automatic connection lifecycle
export async function withClient<T>(
  fn: (client: pg.Client) => Promise<T>,
  connectionString = config.sourceDatabaseUrl || config.databaseUrl
): Promise<T> {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}


