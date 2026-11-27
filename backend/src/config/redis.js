import Redis from 'ioredis';
import { config } from './env.js';
import { logger } from '../utils/logger.js';

let redisClient = null;
let isConnected = false;

export function getRedisClient() {
  if (!redisClient) {
    redisClient = new Redis({
      host: config.redis.host,
      port: config.redis.port,
      password: config.redis.password,
      connectTimeout: 1500,
      maxRetriesPerRequest: null, // Required by BullMQ
      enableReadyCheck: false,
      lazyConnect: true, // Don't throw fatal crash if Redis is offline during cold start
      retryStrategy(times) {
        if (times > 1) {
          return null; // Stop retrying immediately if Redis is offline
        }
        return 500;
      },
    });

    redisClient.on('connect', () => {
      isConnected = true;
      logger.info('Connected to Redis service successfully.');
    });

    redisClient.on('ready', () => {
      isConnected = true;
    });

    redisClient.on('error', (err) => {
      isConnected = false;
      // Log connection error concisely without spamming
      if (err.code !== 'ECONNREFUSED') {
        logger.warn(`Redis connection warning: ${err.message}`);
      }
    });

    redisClient.on('close', () => {
      isConnected = false;
    });
  }

  return redisClient;
}

export async function checkRedisConnection() {
  try {
    const client = getRedisClient();
    if (client.status === 'wait') {
      await Promise.race([
        client.connect(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Redis connection timeout')), 1000)),
      ]);
    }
    const pong = await Promise.race([
      client.ping(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Redis ping timeout')), 1000)),
    ]);
    return { connected: pong === 'PONG', message: 'Redis service reachable' };
  } catch (err) {
    return { connected: false, message: err.message };
  }
}
