import { checkDatabaseConnection } from '../config/db.js';
import { checkRedisConnection } from '../config/redis.js';
import { config } from '../config/env.js';

const startTime = Date.now();

export async function getHealthStatus() {
  const [dbStatus, redisStatus] = await Promise.all([
    checkDatabaseConnection(),
    checkRedisConnection(),
  ]);

  const uptimeSeconds = Math.floor((Date.now() - startTime) / 1000);

  // Overall status is OK as long as the API server is healthy;
  // degraded if external dependencies like DB or Redis are not reachable.
  const isFullyHealthy = dbStatus.connected && redisStatus.connected;
  const status = isFullyHealthy ? 'healthy' : 'degraded';

  return {
    status,
    environment: config.nodeEnv,
    uptimeSeconds,
    timestamp: new Date().toISOString(),
    services: {
      api: {
        status: 'online',
        runtime: `Node.js ${process.version}`,
      },
      database: {
        provider: 'postgresql',
        status: dbStatus.connected ? 'connected' : 'disconnected',
        details: dbStatus.message,
      },
      redis: {
        provider: 'bullmq/redis',
        status: redisStatus.connected ? 'connected' : 'disconnected',
        details: redisStatus.message,
      },
      pythonMicroservice: {
        configuredUrl: config.pythonServiceUrl,
        purpose: 'Data Profiling, Schema Validation & CSV Transformation Engine',
      },
    },
  };
}
