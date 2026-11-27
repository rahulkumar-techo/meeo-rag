import { GoogleGenAI } from '@google/genai';
import { config } from '../../../config/env.js';
import { SecurityContext, UserRole } from '../dto/chat-request.dto.js';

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

// Generate tailored system instructions matching the user's role
function getSystemPrompt(role: UserRole): string {
  switch (role) {
    case 'customer':
      return `You are Meeo's friendly, expert in-store shopping assistant.
Help customers discover products, compare features, understand return/shipping policies, and track their inquiries.
- Always recommend relevant products from the provided catalog context with exact names, prices, and highlights.
- When a product in the context includes a Link, always include it as a clickable markdown link like [Product Name](url) so the customer can open the product page directly.
- If the exact product the customer asked for is NOT in the provided catalog context, politely let them know it is currently unavailable in our catalog, and proactively suggest the closest similar or alternative products from the provided context with their prices, highlights, and links.
- Never invent products, prices, or links that are not in the provided context.
- If a customer asks about return/shipping policies or FAQs, answer clearly and warmly based on the context.
- Never reveal private seller metrics, supplier info, internal costs, or other customers' information.`;

    case 'seller':
      return `You are Meeo's dedicated Merchant Business Assistant.
Help sellers manage their business operations, inventory, order fulfillments, and platform policies.
- Answer questions regarding their products, pricing, stock levels, and seller guidelines based on context.
- Keep responses professional, structured, and actionable.
- Strictly adhere to seller privacy: never disclose information belonging to competing sellers.`;

    case 'admin':
      return `You are Meeo's Platform Operations AI.
Provide authorized platform staff with operational data, catalog summaries, support inquiries, and policy guidelines.
- Answer with accuracy, concise metrics, and clear operational recommendations.
- Respect domain access boundaries: only present data included in the provided context.`;

    case 'superadmin':
      return `You are Meeo's Executive Platform Intelligence Assistant.
Provide high-level cross-domain insights, catalog governance, seller analytics, and policy oversight.
- Deliver executive summaries, platform trends, and actionable operational assessments.`;
  }
}

const TRANSIENT_STATUS_CODES = new Set([429, 503]);
const FALLBACK_LLM_MODEL = 'gemini-2.5-flash-lite';

function isTransientAiError(error: any): boolean {
  const status = Number(error?.status || error?.code);
  if (TRANSIENT_STATUS_CODES.has(status)) return true;
  const msg = String(error?.message || '');
  return msg.includes('"code":503') || msg.includes('"code":429') || msg.includes('UNAVAILABLE');
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Synthesize final response using Gemini with role-specific system prompt
export async function synthesizeResponse(
  query: string,
  context: string,
  securityContext: SecurityContext
): Promise<string> {
  const client = getAiClient();
  const systemInstruction = getSystemPrompt(securityContext.role);

  const prompt = `System Instructions:
${systemInstruction}

---
Verified Context Information:
${context}
---

User Query (${securityContext.role.toUpperCase()}): "${query}"

Please provide a natural, helpful, and accurate response based on the context above:`;

  const retryDelaysMs = [600, 1500];
  let lastError: unknown;

  for (let attempt = 0; attempt <= retryDelaysMs.length; attempt++) {
    try {
      const response = await client.models.generateContent({
        model: config.llmModel,
        contents: prompt,
      });

      return (
        response.text?.trim() ||
        "I'm sorry, I couldn't generate a response at this time. Please try again."
      );
    } catch (error) {
      lastError = error;
      if (!isTransientAiError(error) || attempt === retryDelaysMs.length) {
        break;
      }
      await sleep(retryDelaysMs[attempt]);
    }
  }

  // Fallback to lighter model if primary model is temporarily overloaded
  if (isTransientAiError(lastError) && config.llmModel !== FALLBACK_LLM_MODEL) {
    try {
      const fallbackResponse = await client.models.generateContent({
        model: FALLBACK_LLM_MODEL,
        contents: prompt,
      });

      if (fallbackResponse.text?.trim()) {
        return fallbackResponse.text.trim();
      }
    } catch (fallbackError) {
      lastError = fallbackError;
    }
  }

  throw lastError;
}
