import { dbPool } from './client.js';

export let isPgVectorActive = false;

// Setup vector extension or native array fallback in PostgreSQL
export async function initDatabaseSchema(): Promise<void> {
  const client = await dbPool.connect();
  try {
    // 1. Try enabling pgvector extension
    try {
      await client.query('CREATE EXTENSION IF NOT EXISTS vector;');
      isPgVectorActive = true;
    } catch {
      isPgVectorActive = false;
      console.log('Notice: pgvector extension not present. Using PostgreSQL native float8[] array mode.');
    }

    if (isPgVectorActive) {
      await client.query(`
        CREATE TABLE IF NOT EXISTS rag_documents (
          id BIGSERIAL PRIMARY KEY,
          content TEXT NOT NULL,
          metadata JSONB DEFAULT '{}'::jsonb,
          embedding vector(3072),
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await client.query(`
        CREATE INDEX IF NOT EXISTS rag_documents_embedding_hnsw
        ON rag_documents USING hnsw (embedding vector_cosine_ops);
      `);
    } else {
      // 2. Pure PostgreSQL fallback using native float8[] array
      await client.query(`
        CREATE TABLE IF NOT EXISTS rag_documents (
          id BIGSERIAL PRIMARY KEY,
          content TEXT NOT NULL,
          metadata JSONB DEFAULT '{}'::jsonb,
          embedding float8[],
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Create native SQL cosine similarity function
      await client.query(`
        CREATE OR REPLACE FUNCTION cosine_similarity(a float8[], b float8[])
        RETURNS float8 AS $func$
        DECLARE
          dot float8 := 0;
          norm_a float8 := 0;
          norm_b float8 := 0;
          i int;
        BEGIN
          FOR i IN 1 .. array_length(a, 1) LOOP
            dot := dot + a[i] * b[i];
            norm_a := norm_a + a[i] * a[i];
            norm_b := norm_b + b[i] * b[i];
          END LOOP;
          IF norm_a = 0 OR norm_b = 0 THEN
            RETURN 0;
          END IF;
          RETURN dot / (sqrt(norm_a) * sqrt(norm_b));
        END;
        $func$ LANGUAGE plpgsql IMMUTABLE;
      `);
    }

    // 3. Create sync watermarks table to track incremental sync state
    await client.query(`
      CREATE TABLE IF NOT EXISTS rag_sync_watermarks (
        source_key VARCHAR(100) PRIMARY KEY,
        last_synced_at TIMESTAMP WITHOUT TIME ZONE DEFAULT '1970-01-01 00:00:00',
        last_id VARCHAR(100) DEFAULT '',
        records_synced INT DEFAULT 0,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 4. Create metadata indexes for instant deduplication lookups
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_rag_docs_source_id ON rag_documents ((metadata->>'source_id'));
      CREATE INDEX IF NOT EXISTS idx_rag_docs_content_hash ON rag_documents ((metadata->>'content_hash'));
    `);
  } finally {
    client.release();
  }
}
