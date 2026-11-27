import { FastifyReply, FastifyRequest } from 'fastify';
import { aiService } from './ai.service.js';
import { extractSecurityContext } from './authorization/permission.service.js';
import { ChatRequestDto } from './dto/chat-request.dto.js';

// Controller handling AI chat requests across customer, seller, and admin roles
export class AiController {
  private handleChatError(
    request: FastifyRequest,
    reply: FastifyReply,
    error: any,
    fallbackMessage: string
  ) {
    request.log.error(error);
    const status = Number(error?.status || error?.code);
    if (status === 503 || status === 429) {
      return reply.code(503).send({
        error: 'AI service is temporarily busy due to high demand. Please try again in a moment.',
      });
    }

    return reply.code(500).send({
      error: fallbackMessage,
      details: error?.message || String(error),
    });
  }

  // General chat endpoint with automatic role detection from headers / body
  async chat(request: FastifyRequest<{ Body: ChatRequestDto }>, reply: FastifyReply) {
    const body = request.body || ({} as ChatRequestDto);
    if (!body.query || typeof body.query !== 'string' || body.query.trim() === '') {
      return reply.code(400).send({ error: 'Field "query" is required' });
    }

    const context = extractSecurityContext(request, body.role);
    try {
      const response = await aiService.dispatchChat(body, context);
      return reply.send(response);
    } catch (error: any) {
      return this.handleChatError(request, reply, error, 'Failed to process chat query');
    }
  }

  // Dedicated Customer / User chat endpoint
  async chatCustomer(request: FastifyRequest<{ Body: ChatRequestDto }>, reply: FastifyReply) {
    const body = request.body || ({} as ChatRequestDto);
    if (!body.query || typeof body.query !== 'string' || body.query.trim() === '') {
      return reply.code(400).send({ error: 'Field "query" is required' });
    }

    const context = extractSecurityContext(request, 'customer');
    try {
      const response = await aiService.chatAsCustomer(body.query.trim(), context, body.top_k);
      return reply.send(response);
    } catch (error: any) {
      return this.handleChatError(request, reply, error, 'Customer chat request failed');
    }
  }

  // Dedicated Seller / Merchant chat endpoint
  async chatSeller(request: FastifyRequest<{ Body: ChatRequestDto }>, reply: FastifyReply) {
    const body = request.body || ({} as ChatRequestDto);
    if (!body.query || typeof body.query !== 'string' || body.query.trim() === '') {
      return reply.code(400).send({ error: 'Field "query" is required' });
    }

    const context = extractSecurityContext(request, 'seller');
    try {
      const response = await aiService.chatAsSeller(body.query.trim(), context, body.top_k);
      return reply.send(response);
    } catch (error: any) {
      return this.handleChatError(request, reply, error, 'Seller chat request failed');
    }
  }

  // Dedicated Admin / Super Admin chat endpoint
  async chatAdmin(request: FastifyRequest<{ Body: ChatRequestDto }>, reply: FastifyReply) {
    const body = request.body || ({} as ChatRequestDto);
    if (!body.query || typeof body.query !== 'string' || body.query.trim() === '') {
      return reply.code(400).send({ error: 'Field "query" is required' });
    }

    const context = extractSecurityContext(request, body.role || 'admin');
    try {
      const response = await aiService.chatAsAdmin(body.query.trim(), context, body.top_k);
      return reply.send(response);
    } catch (error: any) {
      return this.handleChatError(request, reply, error, 'Admin chat request failed');
    }
  }
}

export const aiController = new AiController();
