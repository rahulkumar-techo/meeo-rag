import { config } from '../../../config/env.js';
import { ChatResponse, RetrievedDocument } from '../../../types/index.js';
import { generateAnswer, generateEmbedding } from '../ai/gemini.js';
import { searchSimilarChunks } from './search.js';

// End-to-end RAG retrieval pipeline: Query -> Embedding -> PGVector -> NLP Answer
export async function runRetrievalPipeline(
  query: string,
  topK = config.defaultTopK
): Promise<ChatResponse> {
  // 1. Generate embedding for user query
  const queryVector = await generateEmbedding(query);

  if (queryVector.length === 0) {
    return {
      query,
      answer: 'Failed to generate query embedding.',
      sources: [],
    };
  }

  // 2. Perform semantic search in PostgreSQL
  const sources: RetrievedDocument[] = await searchSimilarChunks(queryVector, topK);

  // 3. Synthesize natural language answer with Gemini LLM using retrieved context
  const contextChunks = sources.map((s) => s.content);
  const answer = await generateAnswer(query, contextChunks);

  return {
    query,
    answer,
    sources,
  };
}
