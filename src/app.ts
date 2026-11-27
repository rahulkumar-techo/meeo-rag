import Fastify, { FastifyInstance } from 'fastify';
import { config } from './config/env.js';
import { aiRoutes } from './modules/ai/ai.routes.js';
import { ragRoutes } from './modules/rag/index.js';
import { clientRoutes } from './routes/client.js';
import { healthRoutes } from './routes/health.js';

export function buildApp(): FastifyInstance {
  const isTest = process.env.NODE_ENV === 'test' || process.argv.includes('--test');

  // Allow up to 50MB payload with human-readable colored logs
  const app = Fastify({
    logger: isTest
      ? false
      : {
          transport: {
            target: 'pino-pretty',
            options: {
              colorize: true,
              translateTime: 'SYS:standard',
              ignore: 'pid,hostname',
            },
          },
        },
    bodyLimit: 50 * 1024 * 1024,
  });

  // Client UI route
  app.register(clientRoutes);

  // Health routes
  app.register(healthRoutes);
  app.register(healthRoutes, { prefix: config.apiPrefix });

  // Role-Based AI routes (/chat, /chat/customer, /chat/seller, /chat/admin)
  app.register(aiRoutes);
  app.register(aiRoutes, { prefix: config.apiPrefix });

  // Modular RAG ingestion & sync routes (/ingest, /sync)
  app.register(ragRoutes);
  app.register(ragRoutes, { prefix: config.apiPrefix });

  return app;
}
