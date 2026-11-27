import { FastifyInstance } from 'fastify';
import fs from 'node:fs';
import path from 'node:path';
import Mustache from 'mustache';
import { config } from '../config/env.js';

export async function clientRoutes(fastify: FastifyInstance) {
  const templatePath = path.resolve(process.cwd(), 'client', 'index.mustache');

  const renderClient = () => {
    const template = fs.readFileSync(templatePath, 'utf-8');
    return Mustache.render(template, {
      projectName: config.projectName,
      apiPrefix: config.apiPrefix,
    });
  };

  // Serve client at root URL
  fastify.get('/', async (request, reply) => {
    try {
      const html = renderClient();
      return reply.type('text/html').send(html);
    } catch {
      return reply.send({
        message: 'Meeo RAG API is running',
        client: '/client',
      });
    }
  });

  // Also serve client explicitly at /client
  fastify.get('/client', async (request, reply) => {
    const html = renderClient();
    return reply.type('text/html').send(html);
  });
}
