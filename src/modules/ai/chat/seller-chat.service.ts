import { ChatResponseDto, SecurityContext } from '../dto/chat-request.dto.js';
import { buildRagContext } from '../rag/context-builder.service.js';
import { synthesizeResponse } from '../rag/response.service.js';
import { retrieveScopedDocuments } from '../rag/retriever.service.js';

// Merchant / Seller Chat Pipeline
export async function handleSellerChat(
  query: string,
  context: SecurityContext,
  topK?: number
): Promise<ChatResponseDto> {
  // Enforce seller role
  const sellerContext: SecurityContext = {
    ...context,
    role: 'seller',
  };

  // 1. Retrieve seller-scoped records (own inventory, assigned orders, platform guidelines)
  const sources = await retrieveScopedDocuments(query, sellerContext, topK);

  // 2. Build seller business context
  const ragContext = buildRagContext(sources, sellerContext);

  // 3. Synthesize merchant advisor response
  const answer = await synthesizeResponse(query, ragContext, sellerContext);

  return {
    answer,
    role: 'seller',
    sources,
    timestamp: new Date().toISOString(),
  };
}
