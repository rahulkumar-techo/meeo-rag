import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { config } from '../config/env.js';

// Factory to instantiate a direct Prisma Client for single-use execution
export function createDirectPrisma(): PrismaClient {
  const adapter = new PrismaPg(config.sourceDatabaseUrl || config.databaseUrl);
  return new PrismaClient({ adapter });
}

// Helper for single-use execution: Create -> Use -> Disconnect
export async function withPrisma<T>(fn: (prisma: PrismaClient) => Promise<T>): Promise<T> {
  const client = createDirectPrisma();
  try {
    return await fn(client);
  } finally {
    await client.$disconnect();
  }
}

// Shared direct Prisma instance
export const prisma = createDirectPrisma();

