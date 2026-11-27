import { config } from '../../../config/env.js';
import { dbPool } from '../../../database/client.js';
import { isPgVectorActive } from '../../../database/schema.js';
import { buildRetrievalPolicyFilter } from '../authorization/retrieval-policy.service.js';
import { RetrievedSourceDto, SecurityContext } from '../dto/chat-request.dto.js';
import { generateEmbedding } from './embedding.service.js';

const NON_PRODUCT_SCOPES = new Set([
  'policies',
  'faqs',
  'seller_guidelines',
  'platform_policies',
  'platform_analytics',
  'orders',
  'support_records',
  'seller_analytics',
]);

function slugifyName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Resolve a direct storefront product URL from metadata
export function resolveProductUrl(metadata: Record<string, unknown>): string | undefined {
  if (typeof metadata.product_url === 'string' && metadata.product_url.trim()) {
    return metadata.product_url.trim();
  }
  if (typeof metadata.url === 'string' && metadata.url.trim()) {
    return metadata.url.trim();
  }

  const scope = typeof metadata.scope === 'string' ? metadata.scope : '';
  if (NON_PRODUCT_SCOPES.has(scope)) {
    return undefined;
  }

  const slug =
    typeof metadata.slug === 'string' && metadata.slug.trim()
      ? metadata.slug.trim()
      : typeof metadata.name === 'string' && metadata.name.trim()
        ? slugifyName(metadata.name)
        : '';

  return slug ? `${config.storefrontUrl}/product/${slug}` : undefined;
}

// Collapse duplicate rows and multiple chunks of the same product into one entry
function deduplicateSourcesByProduct(rows: any[], topK: number): RetrievedSourceDto[] {
  const grouped = new Map<
    string,
    {
      bestRow: any;
      bestScore: number;
      chunks: { index: number; content: string }[];
      seenContent: Set<string>;
    }
  >();

  for (const row of rows) {
    const meta = (row.metadata || {}) as Record<string, unknown>;
    const key = String(
      meta.source_id || meta.slug || meta.sku || meta.name || `doc-${row.id}`
    );
    const score = Number(row.score);
    const chunkIndex = typeof meta.chunkIndex === 'number' ? meta.chunkIndex : 0;
    const content = String(row.content || '').trim();

    const existing = grouped.get(key);
    if (!existing) {
      const seenContent = new Set<string>();
      if (content) seenContent.add(content);
      grouped.set(key, {
        bestRow: row,
        bestScore: score,
        chunks: content ? [{ index: chunkIndex, content }] : [],
        seenContent,
      });
    } else {
      if (score > existing.bestScore) {
        existing.bestScore = score;
        existing.bestRow = row;
      }
      if (content && !existing.seenContent.has(content)) {
        existing.seenContent.add(content);
        existing.chunks.push({ index: chunkIndex, content });
      }
    }
  }

  const results: RetrievedSourceDto[] = [];
  for (const entry of grouped.values()) {
    entry.chunks.sort((a, b) => a.index - b.index);
    const mergedContent = entry.chunks.map((c) => c.content).join('\n');
    const meta = { ...((entry.bestRow.metadata || {}) as Record<string, unknown>) };
    const productUrl = resolveProductUrl(meta);
    if (productUrl) {
      meta.product_url = productUrl;
    }
    const resolvedImage =
      meta.image_url || meta.imageUrl || meta.thumbnailUrl || meta.image;
    if (typeof resolvedImage === 'string' && resolvedImage.trim()) {
      meta.image_url = resolvedImage.trim();
    }

    results.push({
      id: entry.bestRow.id,
      content: mergedContent || entry.bestRow.content,
      score: entry.bestScore,
      metadata: meta,
    });
  }

  return results.slice(0, topK);
}

// Retrieve top-k vector chunks respecting role-based retrieval policy
export async function retrieveScopedDocuments(
  query: string,
  context: SecurityContext,
  topK: number = config.defaultTopK
): Promise<RetrievedSourceDto[]> {
  const queryVector = await generateEmbedding(query);
  const client = await dbPool.connect();
  const candidateLimit = Math.max(topK * 4, 20);

  try {
    if (isPgVectorActive) {
      // 1. Vector DB with pgvector HNSW
      const filter = buildRetrievalPolicyFilter(context, 3);
      const sql = `
        SELECT 
          id,
          content,
          metadata,
          ROUND((1 - (embedding <=> $1::vector))::numeric, 4) AS score
        FROM rag_documents
        WHERE ${filter.sqlFilter}
        ORDER BY embedding <=> $1::vector ASC
        LIMIT $2;
      `;

      const params = [JSON.stringify(queryVector), candidateLimit, ...filter.params];
      const res = await client.query(sql, params);

      return deduplicateSourcesByProduct(res.rows, topK);
    } else {
      // 2. Vector DB with native PostgreSQL float8[] cosine_similarity function
      const filter = buildRetrievalPolicyFilter(context, 3);
      const sql = `
        SELECT 
          id,
          content,
          metadata,
          ROUND(cosine_similarity(embedding, $1)::numeric, 4) AS score
        FROM rag_documents
        WHERE ${filter.sqlFilter}
        ORDER BY score DESC
        LIMIT $2;
      `;

      const params = [queryVector, candidateLimit, ...filter.params];
      const res = await client.query(sql, params);

      return deduplicateSourcesByProduct(res.rows, topK);
    }
  } finally {
    client.release();
  }
}
