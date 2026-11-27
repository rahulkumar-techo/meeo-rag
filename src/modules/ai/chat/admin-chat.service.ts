import { ChatResponseDto, SecurityContext } from '../dto/chat-request.dto.js';
import { buildRagContext } from '../rag/context-builder.service.js';
import { synthesizeResponse } from '../rag/response.service.js';
import { retrieveScopedDocuments } from '../rag/retriever.service.js';

// Admin and Super Admin Chat Pipeline
export async function handleAdminChat(
  query: string,
  context: SecurityContext,
  topK?: number
): Promise<ChatResponseDto> {
  const effectiveRole = context.role === 'superadmin' ? 'superadmin' : 'admin';
  const adminContext: SecurityContext = {
    ...context,
    role: effectiveRole,
  };

  // 1. Retrieve authorized operational records matching admin permissions
  const sources = await retrieveScopedDocuments(query, adminContext, topK);

  // 2. Build platform operational context
  const ragContext = buildRagContext(sources, adminContext);

  // 3. Synthesize operational intelligence answer
  const answer = await synthesizeResponse(query, ragContext, adminContext);

  return {
    answer,
    role: effectiveRole,
    sources,
    timestamp: new Date().toISOString(),
  };
}
