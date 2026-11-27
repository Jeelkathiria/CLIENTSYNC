/**
 * ClientSync Transformation Repository
 * Dual-mode: Prisma PostgreSQL with resilient in-memory fallback store.
 */

import { prisma } from '../config/db.js';
import { logger } from '../utils/logger.js';
import { checkPrismaStatus } from './store.js';

// In-Memory store for transformation execution results
export const memoryTransformationJobs = new Map();

/**
 * Save transformation execution job and error summary
 */
export async function saveTransformationJob({
  workspaceId = 'ws-default',
  importId,
  rulesApplied = {},
  errorsSummary = [],
  stats = {},
  status = 'COMPLETED',
}) {
  const isOnline = await checkPrismaStatus(prisma);
  const id = `tjob-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date();

  const totalRecords = stats.totalRows || 0;
  const transformedCount = stats.changedRowsCount || 0;
  const errorCount = stats.errorCount || 0;
  const warningCount = stats.warningCount || 0;

  if (isOnline) {
    try {
      const created = await prisma.transformationJob.create({
        data: {
          id,
          workspaceId,
          importId,
          status,
          totalRecords,
          transformedCount,
          errorCount,
          warningCount,
          rulesApplied,
          errorsSummary: errorsSummary.slice(0, 100), // Cap top 100 in database
        },
      });
      return created;
    } catch (err) {
      logger.warn(`Prisma saveTransformationJob error: ${err.message}. Using resilient store.`);
    }
  }

  const memoryJob = {
    id,
    workspaceId,
    importId,
    status,
    totalRecords,
    transformedCount,
    errorCount,
    warningCount,
    rulesApplied,
    errorsSummary,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  memoryTransformationJobs.set(id, memoryJob);
  return memoryJob;
}

/**
 * Get transformation job for an import
 */
export async function getTransformationJobByImportId(importId) {
  const isOnline = await checkPrismaStatus(prisma);

  if (isOnline) {
    try {
      const job = await prisma.transformationJob.findFirst({
        where: { importId },
        orderBy: { createdAt: 'desc' },
      });
      if (job) return job;
    } catch (err) {
      logger.warn(`Prisma getTransformationJobByImportId error: ${err.message}.`);
    }
  }

  for (const j of memoryTransformationJobs.values()) {
    if (j.importId === importId) {
      return j;
    }
  }
  return null;
}
