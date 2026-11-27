import app from './app.js';
import { config } from './config/env.js';
import { logger } from './utils/logger.js';
import { prisma } from './config/db.js';
import { getRedisClient } from './config/redis.js';

const server = app.listen(config.port, () => {
  logger.success(`🚀 ClientSync Express API running on http://localhost:${config.port}`);
  logger.info(`👉 Health check: http://localhost:${config.port}/api/health`);
  logger.info(`👉 API Documentation: http://localhost:${config.port}/api`);
  logger.info(`🌍 Environment: ${config.nodeEnv}`);
});

// Graceful Shutdown Handler
async function gracefulShutdown(signal) {
  logger.info(`Received ${signal}. Shutting down gracefully...`);
  
  server.close(async () => {
    logger.info('HTTP server closed.');

    try {
      await prisma.$disconnect();
      logger.info('Prisma disconnected.');
    } catch (e) {
      // Ignore disconnect error
    }

    try {
      const redis = getRedisClient();
      redis.disconnect();
      logger.info('Redis client disconnected.');
    } catch (e) {
      // Ignore disconnect error
    }

    logger.success('ClientSync shutdown complete.');
    process.exit(0);
  });

  // Force shutdown if cleanup hangs
  setTimeout(() => {
    logger.error('Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 10000);
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
