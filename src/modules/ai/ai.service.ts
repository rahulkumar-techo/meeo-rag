import { handleAdminChat } from './chat/admin-chat.service.js';
import { handleCustomerChat } from './chat/customer-chat.service.js';
import { handleSellerChat } from './chat/seller-chat.service.js';
import { ChatRequestDto, ChatResponseDto, SecurityContext } from './dto/chat-request.dto.js';

// Central AI Service orchestrating chat pipelines based on caller role
export class AiService {
  // Dispatch chat based on security context role
  async dispatchChat(
    dto: ChatRequestDto,
    context: SecurityContext
  ): Promise<ChatResponseDto> {
    switch (context.role) {
      case 'seller':
        return handleSellerChat(dto.query, context, dto.top_k);

      case 'admin':
      case 'superadmin':
        return handleAdminChat(dto.query, context, dto.top_k);

      case 'customer':
      default:
        return handleCustomerChat(dto.query, context, dto.top_k);
    }
  }

  // Explicit customer shopping chat
  async chatAsCustomer(
    query: string,
    context: SecurityContext,
    topK?: number
  ): Promise<ChatResponseDto> {
    return handleCustomerChat(query, context, topK);
  }

  // Explicit seller business chat
  async chatAsSeller(
    query: string,
    context: SecurityContext,
    topK?: number
  ): Promise<ChatResponseDto> {
    return handleSellerChat(query, context, topK);
  }

  // Explicit admin operations chat
  async chatAsAdmin(
    query: string,
    context: SecurityContext,
    topK?: number
  ): Promise<ChatResponseDto> {
    return handleAdminChat(query, context, topK);
  }
}

export const aiService = new AiService();
