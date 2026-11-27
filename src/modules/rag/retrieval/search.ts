import { dbPool } from '../../../database/client.js';
import { isPgVectorActive } from '../../../database/schema.js';
import { RetrievedDocument } from '../../../types/index.js';

// Query PostgreSQL for the closest chunks using cosine similarity
export async function searchSimilarChunks(
  queryVector: number[],
  topK: number
): Promise<RetrievedDocument[]> {
  let sql: string;
  let params: unknown[];

  if (isPgVectorActive) {
    const vectorString = JSON.stringify(queryVector);
    sql = `
      SELECT 
        id,
        content,
        metadata,
        ROUND((1 - (embedding <=> $1::vector))::numeric, 4) AS score
      FROM rag_documents
      ORDER BY embedding <=> $1::vector ASC
      LIMIT $2;
    `;
    params = [vectorString, topK];
  } else {
    sql = `
      SELECT 
        id,
        content,
        metadata,
        ROUND(cosine_similarity(embedding, $1)::numeric, 4) AS score
      FROM rag_documents
      ORDER BY score DESC
      LIMIT $2;
    `;
    params = [queryVector, topK];
  }

  const result = await dbPool.query(sql, params);

  return result.rows.map((row) => ({
    id: Number(row.id),
    content: row.content,
    metadata: row.metadata || {},
    score: Number(row.score),
  }));
}
