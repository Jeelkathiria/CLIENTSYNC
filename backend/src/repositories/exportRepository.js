/**
 * ClientSync Export Repository
 * Dual-mode: Prisma PostgreSQL with resilient in-memory fallback store.
 */

import { prisma } from '../config/db.js';
import { logger } from '../utils/logger.js';
import { checkPrismaStatus } from './store.js';

export const memoryExports = new Map();

/**
 * Save generated export metadata and CSV content
 */
export async function saveExport({
  id,
  workspaceId = 'ws-default',
  importId,
  exportType = 'READY_AND_WARNING',
  fileName,
  fileSize = 0,
  totalRecords = 0,
  exportedRecords = 0,
  excludedRecords = 0,
  downloadUrl = null,
  csvContent = '',
  status = 'COMPLETED',
}) {
  const isOnline = await checkPrismaStatus(prisma);
  const exportId = id || `exp-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date();

  if (isOnline) {
    try {
      const created = await prisma.export.create({
        data: {
          id: exportId,
          workspaceId,
          importId,
          exportType,
          fileName,
          fileSize,
          totalRecords,
          exportedRecords,
          excludedRecords,
          downloadUrl: downloadUrl || `/api/exports/${exportId}/download`,
          csvContent: csvContent.length > 500000 ? csvContent.slice(0, 500000) : csvContent,
          status,
        },
      });
      return created;
    } catch (err) {
      logger.warn(`Prisma saveExport error: ${err.message}. Using resilient store.`);
    }
  }

  const memoryExport = {
    id: exportId,
    workspaceId,
    importId,
    exportType,
    fileName,
    fileSize,
    totalRecords,
    exportedRecords,
    excludedRecords,
    downloadUrl: downloadUrl || `/api/exports/${exportId}/download`,
    csvContent,
    status,
    createdAt: now.toISOString(),
  };

  memoryExports.set(exportId, memoryExport);
  return memoryExport;
}

/**
 * Get export by ID
 */
export async function getExportById(exportId, workspaceId = null) {
  const isOnline = await checkPrismaStatus(prisma);

  if (isOnline) {
    try {
      const where = { id: exportId };
      if (workspaceId) where.workspaceId = workspaceId;
      const exp = await prisma.export.findFirst({ where });
      if (exp) return exp;
    } catch (err) {
      logger.warn(`Prisma getExportById error: ${err.message}.`);
    }
  }

  const mem = memoryExports.get(exportId);
  if (mem) {
    if (!workspaceId || mem.workspaceId === workspaceId) {
      return mem;
    }
  }
  return null;
}

/**
 * Get exports by import ID
 */
export async function getExportsByImportId(importId, workspaceId = null) {
  const isOnline = await checkPrismaStatus(prisma);

  if (isOnline) {
    try {
      const where = { importId };
      if (workspaceId) where.workspaceId = workspaceId;
      return await prisma.export.findMany({
        where,
        orderBy: { createdAt: 'desc' },
      });
    } catch (err) {
      logger.warn(`Prisma getExportsByImportId error: ${err.message}.`);
    }
  }

  const results = [];
  for (const exp of memoryExports.values()) {
    if (exp.importId === importId && (!workspaceId || exp.workspaceId === workspaceId)) {
      results.push(exp);
    }
  }
  return results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}
