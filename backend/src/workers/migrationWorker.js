import { Worker } from 'bullmq';
import { getRedisClient } from '../config/redis.js';
import { logger } from '../utils/logger.js';

let migrationWorker = null;

export function initMigrationWorker() {
  if (migrationWorker) return migrationWorker;

  const redis = getRedisClient();

  migrationWorker = new Worker(
    'csv-migration-queue',
    async (job) => {
      logger.info(`[BullMQ Worker] Processing job ${job.id} (${job.name})...`);
      
      // Phase 2.1 Foundation scaffold: Real processing engine belongs to Phase 2.2+
      // In Phase 2.2, this will coordinate with the Python service and PostgreSQL batch streaming
      await new Promise(resolve => setTimeout(resolve, 500));

      return {
        processed: true,
        jobId: job.id,
        importId: job.data.importId,
        completedAt: new Date().toISOString(),
      };
    },
    {
      connection: redis,
      concurrency: 5,
    }
  );

  migrationWorker.on('completed', (job, result) => {
    logger.success(`[BullMQ Worker] Job ${job.id} completed successfully. Result:`, result);
  });

  migrationWorker.on('failed', (job, err) => {
    logger.error(`[BullMQ Worker] Job ${job?.id} failed: ${err.message}`);
  });

  migrationWorker.on('error', (err) => {
    logger.warn(`[BullMQ Worker] Worker encountered connection warning: ${err.message}`);
  });

  logger.info('BullMQ Migration Worker initialized and listening for jobs.');
  return migrationWorker;
}
