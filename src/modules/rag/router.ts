import { FastifyInstance } from 'fastify';
import { IngestDocumentInput } from '../../types/index.js';
import { debouncedSyncProductsFromDatabase, syncProductsFromDatabase } from './ingestion/db-sync.js';
import { runIngestionPipeline } from './ingestion/pipeline.js';

export async function ragRoutes(fastify: FastifyInstance) {
  // 1. Direct PostgreSQL Database Incremental Sync (with p-debounce connection protection)
  fastify.post('/sync', async (request, reply) => {
    try {
      const body = (request.body || {}) as { immediate?: boolean; batchSize?: number };
      const syncFn = body.immediate ? syncProductsFromDatabase : debouncedSyncProductsFromDatabase;
      const result = await syncFn(body.batchSize || 50);

      return reply.send({
        success: true,
        message: 'Database incremental synchronization completed.',
        result,
      });
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({
        error: 'Database sync failed',
        details: error?.message || String(error),
      });
    }
  });

  // 2. Raw JSON / Batch Documents Ingestion Endpoint
  fastify.post('/ingest', async (request, reply) => {
    const body = request.body as any;

    if (!body) {
      return reply.code(400).send({ error: 'Request body cannot be empty.' });
    }

    let rawItems: any[] = [];
    if (Array.isArray(body)) {
      rawItems = body;
    } else if (Array.isArray(body.documents)) {
      rawItems = body.documents;
    } else if (Array.isArray(body.items)) {
      rawItems = body.items;
    } else if (typeof body.content === 'string') {
      rawItems = [body];
    }

    const docs: IngestDocumentInput[] = [];

    for (const item of rawItems) {
      if (!item) continue;

      let text = '';
      if (typeof item === 'string') {
        text = item.trim();
      } else if (item.embedding_text) {
        text = `${item.name ? item.name + '. ' : ''}${item.embedding_text}`;
      } else if (item.content) {
        text = item.content;
      } else if (item.description) {
        text = `${item.name ? item.name + '. ' : ''}${item.description}`;
      }

      if (text.trim()) {
        const metadata = typeof item === 'object' ? { ...item } : {};
        delete metadata.content;
        delete metadata.embedding_text;
        docs.push({ content: text.trim(), metadata });
      }
    }

    if (docs.length === 0) {
      return reply.code(400).send({
        error: 'No valid content found to ingest. Ensure items have "content", "embedding_text", or "description".',
      });
    }

    try {
      const result = await runIngestionPipeline(docs);

      return reply.code(201).send({
        success: true,
        itemsProcessed: docs.length,
        chunksIngested: result.totalChunks,
        message: `Successfully processed ${docs.length} item(s) and stored ${result.totalChunks} vector chunk(s).`,
      });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({
        error: 'Ingestion pipeline failed. Check database connection and Gemini API key.',
      });
    }
  });
}
