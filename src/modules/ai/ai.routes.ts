import { FastifyInstance } from 'fastify';
import { aiController } from './ai.controller.js';
import { ChatRequestDto } from './dto/chat-request.dto.js';

// Fastify routes for Modular AI & RAG system with Role-Based Access Control
export async function aiRoutes(fastify: FastifyInstance) {
  // 1. Unified chat endpoint with header/body role detection
  fastify.post<{ Body: ChatRequestDto }>('/chat', (req, reply) =>
    aiController.chat(req, reply)
  );

  // 2. Customer / Shopper chat endpoint (restricted to public catalog, FAQs, policies, own orders)
  fastify.post<{ Body: ChatRequestDto }>('/chat/customer', (req, reply) =>
    aiController.chatCustomer(req, reply)
  );

  // 3. Seller / Merchant chat endpoint (restricted to own business data, inventory, guidelines)
  fastify.post<{ Body: ChatRequestDto }>('/chat/seller', (req, reply) =>
    aiController.chatSeller(req, reply)
  );

  // 4. Admin / Operations chat endpoint (permission-based access to platform data)
  fastify.post<{ Body: ChatRequestDto }>('/chat/admin', (req, reply) =>
    aiController.chatAdmin(req, reply)
  );
}
