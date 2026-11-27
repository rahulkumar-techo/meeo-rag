import { initDatabaseSchema } from '../database/schema.js';
import { runIngestionPipeline } from '../modules/rag/index.js';
import { productsSeedData } from '../seed/data.seed.js';

async function main() {
  console.log('Connecting to database and verifying schema...');
  await initDatabaseSchema();

  const documents = productsSeedData.map((p) => ({
    content: `${p.name}. ${p.embedding_text} Category: ${p.category} > ${p.subcategory}. Brand: ${p.brand}. Price: ${p.currency} ${p.price}.`,
    metadata: {
      sku: p.sku,
      name: p.name,
      category: p.category,
      subcategory: p.subcategory,
      brand: p.brand,
      price: p.price,
      currency: p.currency,
      available: p.available,
      tags: p.tags,
    },
  }));

  console.log(`Starting ingestion of ${documents.length} product(s)...`);
  const result = await runIngestionPipeline(documents);
  console.log(`Ingestion completed! ${result.totalChunks} chunk(s) stored in PostgreSQL.`);
  process.exit(0);
}

main().catch((err) => {
  console.error('Seed ingestion failed:', err);
  process.exit(1);
});
