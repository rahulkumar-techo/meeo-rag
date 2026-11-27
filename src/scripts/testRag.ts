import { initDatabaseSchema } from '../database/schema.js';
import { runIngestionPipeline, runRetrievalPipeline } from '../modules/rag/index.js';
import { productsSeedData } from '../seed/data.seed.js';

async function runE2ETest() {
  console.log('='.repeat(70));
  console.log('🚀 STARTING FULL E2E RAG TEST (INGESTION & RETRIEVAL PIPELINES)');
  console.log('='.repeat(70));

  // STEP 1: Initialize Database Schema (Extension, Table, HNSW Index)
  console.log('\n[1/3] Initializing PostgreSQL schema & pgvector index...');
  await initDatabaseSchema();
  console.log('✅ Database schema verified.');

  // STEP 2: Ingestion Pipeline Test with Product Catalog Seed
  console.log(`\n[2/3] Ingesting ${productsSeedData.length} products from seed file...`);
  const documentsToIngest = productsSeedData.map((p) => ({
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

  const ingestResult = await runIngestionPipeline(documentsToIngest);
  console.log(`✅ Ingestion Successful! Total vector chunks ingested: ${ingestResult.totalChunks}`);

  // STEP 3: Retrieval & NLP Synthesis Test with Realistic User Queries
  console.log('\n[3/3] Testing Retrieval Pipeline with user queries...');

  const testQueries = [
    'I need lightweight shoes for morning jogging and gym workouts',
    'Looking for a water resistant backpack to carry a 15-inch laptop to office',
    'Suggest something to keep my water or coffee cold/hot while travelling',
    'Do you have a simple black cotton t-shirt for daily casual wear?',
    'Any wireless earbuds with a case for taking calls and listening to music?',
    'Can you tell me about the iPhone 16 Pro camera features and price?',
  ];

  for (let i = 0; i < testQueries.length; i++) {
    const query = testQueries[i];
    console.log('\n' + '-'.repeat(70));
    console.log(`🔍 Test Query ${i + 1}: "${query}"`);
    console.log('-'.repeat(70));

    const result = await runRetrievalPipeline(query, 3);

    console.log('\n🤖 AI Synthesized Answer:');
    console.log(result.answer);

    console.log(`\n📦 Top Retrieved Product Chunks (${result.sources.length}):`);
    result.sources.forEach((source, idx) => {
      const meta = source.metadata as Record<string, unknown>;
      console.log(`   [${idx + 1}] Score: ${source.score} | SKU: ${meta.sku || 'N/A'} | Product: ${meta.name || 'N/A'}`);
      console.log(`       Preview: ${source.content.slice(0, 100)}...`);
    });
  }

  console.log('\n' + '='.repeat(70));
  console.log('🎉 ALL RAG PIPELINE TESTS COMPLETED SUCCESSFULLY!');
  console.log('='.repeat(70));
}

runE2ETest()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌ E2E Test Failed:', err);
    process.exit(1);
  });
