import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger.js';

let prismaInstance = null;

export function getPrismaClient() {
  if (!prismaInstance) {
    prismaInstance = new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  }
  return prismaInstance;
}

export const prisma = getPrismaClient();

export async function checkDatabaseConnection() {
  try {
    // Fast ping query to verify database connectivity
    await prisma.$queryRaw`SELECT 1`;
    return { connected: true, message: 'PostgreSQL database connected via Prisma' };
  } catch (error) {
    logger.warn(`PostgreSQL connection check failed: ${error.message}`);
    return { connected: false, message: error.message };
  }
}
