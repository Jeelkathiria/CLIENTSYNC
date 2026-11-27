import { Queue } from 'bullmq';
import { getRedisClient } from '../config/redis.js';
import { logger } from '../utils/logger.js';

let migrationQueue = null;

export function getMigrationQueue() {
  if (!migrationQueue) {
    const redis = getRedisClient();
    migrationQueue = new Queue('csv-migration-queue', {
      connection: redis,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: { count: 100 },
        removeOnFail: { count: 200 },
      },
    });

    logger.info('BullMQ Migration Queue initialized: csv-migration-queue');
  }

  return migrationQueue;
}

/**
 * Add a data migration / CSV ingestion job to BullMQ queue
 */
export async function addMigrationJob({ importId, workspaceId, userId, filePath, metadata = {} }) {
  const queue = getMigrationQueue();
  const job = await queue.add('process-csv-migration', {
    importId,
    workspaceId,
    userId,
    filePath,
    metadata,
    enqueuedAt: new Date().toISOString(),
  });

  logger.info(`Migration job enqueued: ${job.id} for importId=${importId}`);
  return job;
}
