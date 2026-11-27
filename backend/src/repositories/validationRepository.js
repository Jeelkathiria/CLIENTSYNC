/**
 * ClientSync Validation Repository
 * Dual-mode: Prisma PostgreSQL with resilient in-memory fallback store.
 */

import { prisma } from '../config/db.js';
import { logger } from '../utils/logger.js';
import { checkPrismaStatus } from './store.js';

export const memoryValidationRuns = new Map();

/**
 * Save a validation run result
 */
export async function saveValidationRun({
  id,
  workspaceId = 'ws-default',
  importId,
  destinationSchemaId,
  status = 'VALIDATED',
  summary = {},
  records = [],
  schemaIssues = [],
}) {
  const isOnline = await checkPrismaStatus(prisma);
  const runId = id || `vrun-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date();

  const totalRecords = summary.totalRecords || records.length || 0;
  const readyCount = summary.readyCount || 0;
  const warningCount = summary.warningCount || 0;
  const blockedCount = summary.blockedCount || 0;
  const errorCount = summary.totalErrors || 0;
  const duplicateCount = summary.duplicateCount || 0;

  if (isOnline) {
    try {
      const created = await prisma.validationRun.create({
        data: {
          id: runId,
          workspaceId,
          importId,
          destinationSchemaId: destinationSchemaId || null,
          status,
          totalRecords,
          readyCount,
          warningCount,
          blockedCount,
          errorCount,
          duplicateCount,
          summary,
          recordsSummary: records.slice(0, 50).map(r => ({
            id: r._recordId,
            rowNumber: r._rowNumber,
            status: r._validationStatus,
            errorCount: r._errorCount,
            warningCount: r._warningCount,
          })),
        },
      });
      return created;
    } catch (err) {
      logger.warn(`Prisma saveValidationRun error: ${err.message}. Using resilient store.`);
    }
  }

  const memoryRun = {
    id: runId,
    workspaceId,
    importId,
    destinationSchemaId,
    status,
    totalRecords,
    readyCount,
    warningCount,
    blockedCount,
    errorCount,
    duplicateCount,
    summary,
    records,
    schemaIssues,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  memoryValidationRuns.set(runId, memoryRun);
  return memoryRun;
}

/**
 * Get the latest validation run for an import
 */
export async function getValidationRunByImportId(importId, workspaceId = null) {
  const isOnline = await checkPrismaStatus(prisma);

  if (isOnline) {
    try {
      const where = { importId };
      if (workspaceId) where.workspaceId = workspaceId;

      const run = await prisma.validationRun.findFirst({
        where,
        orderBy: { createdAt: 'desc' },
      });
      if (run) return run;
    } catch (err) {
      logger.warn(`Prisma getValidationRunByImportId error: ${err.message}.`);
    }
  }

  // Check fallback memory store
  let latest = null;
  for (const r of memoryValidationRuns.values()) {
    if (r.importId === importId && (!workspaceId || r.workspaceId === workspaceId)) {
      if (!latest || new Date(r.createdAt) > new Date(latest.createdAt)) {
        latest = r;
      }
    }
  }
  return latest;
}
