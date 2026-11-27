import { GoogleGenAI } from '@google/genai';
import { config } from '../../../config/env.js';

let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    if (!config.geminiApiKey) {
      throw new Error('GEMNIAPI_KEY is not configured in .env');
    }
    aiClient = new GoogleGenAI({ apiKey: config.geminiApiKey });
  }
  return aiClient;
}

// Generate 3072-dimensional vector embedding for text
export async function generateEmbedding(text: string): Promise<number[]> {
  const client = getAiClient();
  const response = await client.models.embedContent({
    model: config.embeddingModel,
    contents: text,
  });

  const values = response?.embeddings?.[0]?.values;
  if (!values || values.length === 0) {
    throw new Error('Embedding generation returned empty vector');
  }

  return Array.from(values);
}
