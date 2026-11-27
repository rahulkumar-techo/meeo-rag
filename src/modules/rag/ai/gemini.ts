import { GoogleGenAI } from '@google/genai';
import { config } from '../../../config/env.js';

const ai = new GoogleGenAI({ apiKey: config.geminiApiKey });

// Generate a 3072-dimension vector embedding for text
export async function generateEmbedding(text: string): Promise<number[]> {
  const response = await ai.models.embedContent({
    model: config.embeddingModel,
    contents: text,
  });

  const values = response?.embeddings?.[0]?.values;
  return values ? Array.from(values) : [];
}

// Generate a natural, helpful, user-friendly shopping assistant response
export async function generateAnswer(query: string, contextChunks: string[]): Promise<string> {
  if (contextChunks.length === 0) {
    return "I couldn't find any products in our store matching your request. Could you try describing what you're looking for with different keywords or categories?";
  }

  const prompt = `You are a friendly, helpful, and natural AI shopping assistant for an online store.
A customer is reaching out with this query: "${query}"

Relevant products from our store catalog:
${contextChunks.map((c, i) => `[Product ${i + 1}]\n${c}`).join('\n\n')}

Guidelines for your response:
1. Speak naturally, warmly, and helpfully like a real shopping assistant.
2. Recommend the best matching product(s) from the catalog above.
3. Highlight practical details that answer the customer's intent: product name, material, fit, color, key benefits, and price (e.g. ₹499).
4. Never say "I do not know" when matching products are provided. If the user asks for "best t-shirt" or expresses a need, suggest the most suitable item from the catalog and explain why it fits them.
5. Keep your answer conversational, helpful, and clear (2 to 4 sentences).

Helpful recommendation:`;

  const response = await ai.models.generateContent({
    model: config.llmModel,
    contents: prompt,
  });

  return response?.text?.trim() || 'Here are the recommended items from our catalog.';
}
