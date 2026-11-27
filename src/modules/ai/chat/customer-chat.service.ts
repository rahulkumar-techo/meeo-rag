import { ChatResponseDto, SecurityContext } from '../dto/chat-request.dto.js';
import { buildRagContext } from '../rag/context-builder.service.js';
import { synthesizeResponse } from '../rag/response.service.js';
import { retrieveScopedDocuments } from '../rag/retriever.service.js';

// Customer / Shopper Chat Pipeline
export async function handleCustomerChat(
  query: string,
  context: SecurityContext,
  topK?: number
): Promise<ChatResponseDto> {
  // Enforce customer role in security context
  const customerContext: SecurityContext = {
    ...context,
    role: 'customer',
  };

  // 1. Retrieve customer-scoped catalog, policy, and FAQ documents
  const sources = await retrieveScopedDocuments(query, customerContext, topK);

  // 2. Build sanitized customer context (no private seller data or other users' PII)
  const ragContext = buildRagContext(sources, customerContext);

  // 3. Synthesize natural shopping assistant answer
  const answer = await synthesizeResponse(query, ragContext, customerContext);

  return {
    answer,
    role: 'customer',
    sources,
    timestamp: new Date().toISOString(),
  };
}
