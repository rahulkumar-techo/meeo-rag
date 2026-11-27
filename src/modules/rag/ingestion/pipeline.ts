import { config } from '../../../config/env.js';
import { dbPool } from '../../../database/client.js';
import { isPgVectorActive } from '../../../database/schema.js';
import { DocumentChunk, IngestDocumentInput } from '../../../types/index.js';
import { generateEmbedding } from '../ai/gemini.js';
import { chunkText } from './chunker.js';

// Ingest documents in chunks and batch-process embeddings into PostgreSQL
export async function runIngestionPipeline(
  documents: IngestDocumentInput[]
): Promise<{ totalChunks: number }> {
  if (!documents || documents.length === 0) {
    return { totalChunks: 0 };
  }

  // 1. Chunk all incoming documents
  const allChunks: { content: string; metadata: Record<string, unknown> }[] = [];

  for (const doc of documents) {
    const textChunks = chunkText(doc.content);
    for (let i = 0; i < textChunks.length; i++) {
      allChunks.push({
        content: textChunks[i],
        metadata: {
          ...(doc.metadata || {}),
          chunkIndex: i,
          totalChunks: textChunks.length,
        },
      });
    }
  }

  if (allChunks.length === 0) {
    return { totalChunks: 0 };
  }

  // 2. Process chunks in batches to avoid API rate limits
  const client = await dbPool.connect();
  let insertedCount = 0;

  try {
    // Delete old chunks for any source_id being updated to prevent duplication
    const sourceIds = [
      ...new Set(
        documents
          .map((d) => d.metadata?.source_id)
          .filter((id): id is string | number => id !== undefined && id !== null)
      ),
    ];
    for (const sourceId of sourceIds) {
      await client.query(`DELETE FROM rag_documents WHERE metadata->>'source_id' = $1`, [String(sourceId)]);
    }

    for (let i = 0; i < allChunks.length; i += config.batchSize) {
      const batch = allChunks.slice(i, i + config.batchSize);

      // Generate embeddings in parallel for the batch
      const embeddedBatch: DocumentChunk[] = await Promise.all(
        batch.map(async (chunk) => ({
          content: chunk.content,
          metadata: chunk.metadata,
          vector: await generateEmbedding(chunk.content),
        }))
      );

      // Insert batch into PostgreSQL
      for (const item of embeddedBatch) {
        if (isPgVectorActive) {
          await client.query(
            `INSERT INTO rag_documents (content, metadata, embedding) VALUES ($1, $2, $3::vector);`,
            [item.content, JSON.stringify(item.metadata), JSON.stringify(item.vector)]
          );
        } else {
          await client.query(
            `INSERT INTO rag_documents (content, metadata, embedding) VALUES ($1, $2, $3);`,
            [item.content, JSON.stringify(item.metadata), item.vector]
          );
        }
        insertedCount++;
      }
    }
  } finally {
    client.release();
  }

  return { totalChunks: insertedCount };
}
