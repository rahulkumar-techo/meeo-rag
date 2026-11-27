import crypto from 'node:crypto';
import pDebounce from 'p-debounce';
import { config } from '../../../config/env.js';
import { dbPool } from '../../../database/client.js';
import { withPrisma } from '../../../database/prisma.js';
import { IngestDocumentInput } from '../../../types/index.js';
import { runIngestionPipeline } from './pipeline.js';
import { buildProductSemanticText, EcomProductRow } from './text-builder.js';

export interface SyncResult {
  totalProcessed: number;
  synced: number;
  skipped: number;
  durationMs: number;
  lastSyncedAt?: string;
}

// Helper to compute content hash for change detection
function computeHash(content: string): string {
  return crypto.createHash('sha256').update(content).digest('hex');
}

// Get the latest watermark timestamp for incremental sync
async function getWatermark(sourceKey = 'products'): Promise<{ lastSyncedAt: Date; lastId: string }> {
  const result = await dbPool.query(
    `SELECT last_synced_at, last_id FROM rag_sync_watermarks WHERE source_key = $1`,
    [sourceKey]
  );
  if (result.rows.length > 0) {
    return {
      lastSyncedAt: new Date(result.rows[0].last_synced_at),
      lastId: result.rows[0].last_id || '',
    };
  }
  return { lastSyncedAt: new Date(0), lastId: '' };
}

// Update the watermark after successful sync
async function updateWatermark(sourceKey: string, lastSyncedAt: Date, lastId: string, syncedCount: number) {
  await dbPool.query(
    `INSERT INTO rag_sync_watermarks (source_key, last_synced_at, last_id, records_synced, updated_at)
     VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
     ON CONFLICT (source_key) DO UPDATE
     SET last_synced_at = EXCLUDED.last_synced_at,
         last_id = EXCLUDED.last_id,
         records_synced = rag_sync_watermarks.records_synced + EXCLUDED.records_synced,
         updated_at = CURRENT_TIMESTAMP`,
    [sourceKey, lastSyncedAt, lastId, syncedCount]
  );
}

// Check whether this content hash already exists for this source_id in Vector DB
async function isContentUnchanged(sourceId: string, hash: string): Promise<boolean> {
  const res = await dbPool.query(
    `SELECT 1 FROM rag_documents WHERE metadata->>'source_id' = $1 AND metadata->>'content_hash' = $2 LIMIT 1`,
    [sourceId, hash]
  );
  return res.rowCount !== null && res.rowCount > 0;
}

const DEFAULT_UUID = '00000000-0000-0000-0000-000000000000';

// Core worker: Incremental Keyset fetch from source DB via Prisma 7 single-use client
export async function syncProductsFromDatabase(batchSize = 50): Promise<SyncResult> {
  return await withPrisma(async (prisma) => {
    const startTime = Date.now();
    let totalProcessed = 0;
    let synced = 0;
    let skipped = 0;

    const watermark = await getWatermark('products');
    let currentSyncedAt = watermark.lastSyncedAt;
    let currentLastId = watermark.lastId || DEFAULT_UUID;

    while (true) {
      // 1. Keyset pagination using Prisma 7 type-safe queries on direct client
      const rows = await prisma.products.findMany({
        where: {
          deletedAt: null,
          status: 'ACTIVE',
          OR: [
            { updatedAt: { gt: currentSyncedAt } },
            {
              AND: [
                { updatedAt: currentSyncedAt },
                { id: { gt: currentLastId } },
              ],
            },
          ],
        },
        include: {
          brands: { select: { name: true } },
          categories: { select: { name: true } },
          images: {
            select: { url: true, thumbnailUrl: true },
            orderBy: { sortOrder: 'asc' },
            take: 1,
          },
          product_variants: {
            select: {
              price: true,
              images: {
                select: { url: true, thumbnailUrl: true },
                orderBy: { sortOrder: 'asc' },
                take: 1,
              },
            },
            orderBy: { price: 'asc' },
            take: 1,
          },
        },
        orderBy: [
          { updatedAt: 'asc' },
          { id: 'asc' },
        ],
        take: batchSize,
      });

      if (!rows || rows.length === 0) {
        break; // All caught up
      }

      const docsToEmbed: IngestDocumentInput[] = [];

      // 2. Filter out unchanged products via SHA-256 hash comparison
      for (const row of rows) {
        totalProcessed++;
        const productRow: EcomProductRow = {
          id: row.id,
          name: row.name,
          slug: row.slug,
          description: row.description || '',
          status: row.status,
          specifications: (row.specifications as Record<string, any>) || null,
          updatedAt: row.updatedAt,
          createdAt: row.createdAt,
          category_name: row.categories?.name || null,
          brand_name: row.brands?.name || null,
          min_price: row.product_variants[0]?.price ? Number(row.product_variants[0].price) : null,
        };

        const text = buildProductSemanticText(productRow);
        const hash = computeHash(text);

        const unchanged = await isContentUnchanged(productRow.id, hash);
        if (unchanged) {
          skipped++;
          continue;
        }

        const banner = row.bannerImage as { url?: string; thumbnailUrl?: string } | null;
        const imageUrl =
          row.images?.[0]?.thumbnailUrl ||
          row.images?.[0]?.url ||
          row.product_variants?.[0]?.images?.[0]?.thumbnailUrl ||
          row.product_variants?.[0]?.images?.[0]?.url ||
          banner?.thumbnailUrl ||
          banner?.url ||
          null;

        docsToEmbed.push({
          content: text,
          metadata: {
            source: 'ecom_database',
            source_id: productRow.id,
            content_hash: hash,
            name: productRow.name,
            slug: productRow.slug,
            category: productRow.category_name,
            brand: productRow.brand_name,
            min_price: productRow.min_price,
            image_url: imageUrl,
            updated_at: productRow.updatedAt,
          },
        });
      }

      // 3. Batch embed & store in PostgreSQL Vector DB
      if (docsToEmbed.length > 0) {
        await runIngestionPipeline(docsToEmbed);
        synced += docsToEmbed.length;
      }

      // Advance watermark to last processed record
      const lastRow = rows[rows.length - 1];
      currentSyncedAt = new Date(lastRow.updatedAt);
      currentLastId = lastRow.id;

      await updateWatermark('products', currentSyncedAt, currentLastId, docsToEmbed.length);

      // Micro-pause to keep database load negligible
      if (rows.length === batchSize) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      } else {
        break;
      }
    }

    return {
      totalProcessed,
      synced,
      skipped,
      durationMs: Date.now() - startTime,
      lastSyncedAt: currentSyncedAt.toISOString(),
    };
  });
}

// Debounced version using p-debounce to coalesce burst calls and protect connection pools
export const debouncedSyncProductsFromDatabase = pDebounce(
  syncProductsFromDatabase,
  config.syncDebounceMs
);
