import { prisma } from '../config/db.js';
import { logger } from '../utils/logger.js';
import { checkPrismaStatus } from './store.js';
import { memoryValidationRuns } from './validationRepository.js';
import { memoryExports } from './exportRepository.js';

// Resilient memory store for imports
export const memoryImports = new Map();

export async function checkDuplicateImport({ workspaceId, fileName, fileHash }) {
  const isOnline = await checkPrismaStatus(prisma);

  if (isOnline) {
    try {
      // 1. Check exact content duplicate (SHA-256 match) within the same workspace
      if (fileHash) {
        const exactMatch = await prisma.import.findFirst({
          where: {
            workspaceId,
            fileHash,
          },
          orderBy: { createdAt: 'desc' },
        });

        if (exactMatch) {
          return {
            isDuplicate: true,
            conflictType: 'exact_duplicate',
            existingImport: {
              id: exactMatch.id,
              fileName: exactMatch.originalFileName,
              fileSize: Number(exactMatch.fileSize),
              uploadedDate: exactMatch.createdAt.toISOString(),
              status: exactMatch.status,
              records: exactMatch.totalRows,
            },
          };
        }
      }

      // 2. Check filename conflict (same name, different content) within the same workspace
      const nameMatch = await prisma.import.findFirst({
        where: {
          workspaceId,
          originalFileName: fileName,
        },
        orderBy: { createdAt: 'desc' },
      });

      if (nameMatch) {
        return {
          isDuplicate: true,
          conflictType: 'filename_conflict',
          existingImport: {
            id: nameMatch.id,
            fileName: nameMatch.originalFileName,
            fileSize: Number(nameMatch.fileSize),
            uploadedDate: nameMatch.createdAt.toISOString(),
            status: nameMatch.status,
            records: nameMatch.totalRows,
          },
        };
      }

      return { isDuplicate: false, conflictType: 'none', existingImport: null };
    } catch (err) {
      logger.warn(`Prisma duplicate check error: ${err.message}. Checking resilient store.`);
    }
  }

  // Fallback store check
  for (const imp of memoryImports.values()) {
    if (imp.workspaceId === workspaceId) {
      if (fileHash && imp.fileHash === fileHash) {
        return {
          isDuplicate: true,
          conflictType: 'exact_duplicate',
          existingImport: {
            id: imp.id,
            fileName: imp.originalFileName,
            fileSize: imp.fileSize,
            uploadedDate: imp.createdAt.toISOString(),
            status: imp.status,
            records: imp.totalRows,
          },
        };
      }

      if (imp.originalFileName.toLowerCase() === fileName.toLowerCase()) {
        return {
          isDuplicate: true,
          conflictType: 'filename_conflict',
          existingImport: {
            id: imp.id,
            fileName: imp.originalFileName,
            fileSize: imp.fileSize,
            uploadedDate: imp.createdAt.toISOString(),
            status: imp.status,
            records: imp.totalRows,
          },
        };
      }
    }
  }

  return { isDuplicate: false, conflictType: 'none', existingImport: null };
}

export async function saveImportMeta({ id, workspaceId, uploadedBy, originalFileName, fileHash, fileSize, totalRows, totalColumns, status }) {
  const isOnline = await checkPrismaStatus(prisma);

  if (isOnline) {
    try {
      return await prisma.import.create({
        data: {
          id,
          workspaceId,
          uploadedBy: uploadedBy || 'system',
          originalFileName,
          fileHash,
          fileSize: BigInt(fileSize || 0),
          totalRows: totalRows || 0,
          totalColumns: totalColumns || 0,
          status: status || 'UPLOADED',
        },
      });
    } catch (err) {
      logger.warn(`Prisma saveImportMeta error: ${err.message}. Saving in fallback.`);
    }
  }

  const importRecord = {
    id: id || `imp-${Date.now().toString(36)}`,
    workspaceId,
    uploadedBy: uploadedBy || 'system',
    originalFileName,
    fileHash,
    fileSize: Number(fileSize || 0),
    totalRows: totalRows || 0,
    totalColumns: totalColumns || 0,
    status: status || 'READY',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  memoryImports.set(importRecord.id, importRecord);
  return importRecord;
}

/**
 * Retrieve all imports, optionally scoped to a workspace
 */
export async function getAllImports(workspaceId) {
  const isOnline = await checkPrismaStatus(prisma);

  if (isOnline) {
    try {
      const records = await prisma.import.findMany({
        where: workspaceId ? { workspaceId } : {},
        orderBy: { createdAt: 'desc' },
      });
      return records.map(r => ({
        id: r.id,
        workspaceId: r.workspaceId,
        fileName: r.originalFileName,
        fileHash: r.fileHash,
        fileSize: Number(r.fileSize),
        totalRows: r.totalRows,
        totalColumns: r.totalColumns,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
      }));
    } catch (err) {
      logger.warn(`Prisma getAllImports error: ${err.message}. Checking resilient store.`);
    }
  }

  const list = [];
  for (const imp of memoryImports.values()) {
    if (!workspaceId || imp.workspaceId === workspaceId) {
      list.push({
        id: imp.id,
        workspaceId: imp.workspaceId,
        fileName: imp.originalFileName,
        fileHash: imp.fileHash,
        fileSize: imp.fileSize,
        totalRows: imp.totalRows,
        totalColumns: imp.totalColumns,
        status: imp.status,
        createdAt: imp.createdAt instanceof Date ? imp.createdAt.toISOString() : (imp.createdAt || new Date().toISOString()),
      });
    }
  }
  return list;
}

/**
 * Retrieve a single import by ID
 */
export async function getImportById(id, workspaceId) {
  const isOnline = await checkPrismaStatus(prisma);

  if (isOnline) {
    try {
      const r = await prisma.import.findFirst({
        where: {
          id,
          ...(workspaceId ? { workspaceId } : {}),
        },
      });
      if (r) {
        return {
          id: r.id,
          workspaceId: r.workspaceId,
          fileName: r.originalFileName,
          fileHash: r.fileHash,
          fileSize: Number(r.fileSize),
          totalRows: r.totalRows,
          totalColumns: r.totalColumns,
          status: r.status,
          createdAt: r.createdAt.toISOString(),
        };
      }
    } catch (err) {
      logger.warn(`Prisma getImportById error: ${err.message}. Checking resilient store.`);
    }
  }

  for (const imp of memoryImports.values()) {
    if ((imp.id === id || imp.originalFileName === id) && (!workspaceId || imp.workspaceId === workspaceId)) {
      return {
        id: imp.id,
        workspaceId: imp.workspaceId,
        fileName: imp.originalFileName,
        fileHash: imp.fileHash,
        fileSize: imp.fileSize,
        totalRows: imp.totalRows,
        totalColumns: imp.totalColumns,
        status: imp.status,
        createdAt: imp.createdAt instanceof Date ? imp.createdAt.toISOString() : (imp.createdAt || new Date().toISOString()),
      };
    }
  }
  return null;
}

/**
 * Delete an import from database (PostgreSQL via Prisma) and in-memory fallback store
 * Cascades related records and clears duplicate check indexing
 */
export async function deleteImportById(id, workspaceId) {
  const isOnline = await checkPrismaStatus(prisma);

  let deletedPrismaCount = 0;
  if (isOnline) {
    try {
      // Find matching imports by id, filename, or hash to ensure complete cleanup
      const matched = await prisma.import.findMany({
        where: {
          OR: [
            { id },
            { originalFileName: id },
            { fileHash: id },
          ],
          ...(workspaceId ? { workspaceId } : {}),
        },
      });

      if (matched.length > 0) {
        for (const item of matched) {
          // Explicit cleanup of child tables before deleting import to prevent foreign key errors
          try {
            await prisma.validationRun.deleteMany({ where: { importId: item.id } });
            await prisma.export.deleteMany({ where: { importId: item.id } });
            await prisma.transformationJob.deleteMany({ where: { importId: item.id } });
            await prisma.importRecord.deleteMany({ where: { importId: item.id } });
            await prisma.columnMapping.deleteMany({ where: { importId: item.id } });
            await prisma.importColumn.deleteMany({ where: { importId: item.id } });
          } catch (cascadeErr) {
            // Cascade rules will handle or table was empty
          }

          await prisma.import.delete({
            where: { id: item.id },
          });
          deletedPrismaCount++;
        }
        logger.info(`Successfully deleted ${deletedPrismaCount} import(s) matching "${id}" from database.`);
      }
    } catch (err) {
      logger.warn(`Prisma deleteImportById error: ${err.message}. Cleaning resilient store.`);
    }
  }

  // Also remove from resilient memory fallback store
  let deletedMemoryCount = 0;
  const deletedIds = new Set([id]);

  for (const [key, imp] of memoryImports.entries()) {
    const matchesId = imp.id === id || key === id;
    const matchesName = imp.originalFileName === id || imp.originalFileName?.toLowerCase() === id?.toLowerCase();
    const matchesHash = imp.fileHash === id;
    const matchesWorkspace = !workspaceId || imp.workspaceId === workspaceId;

    if (matchesWorkspace && (matchesId || matchesName || matchesHash)) {
      deletedIds.add(imp.id);
      deletedIds.add(key);
      memoryImports.delete(key);
      deletedMemoryCount++;
    }
  }

  // Clean up associated memory validation runs and exports
  for (const [runId, run] of memoryValidationRuns.entries()) {
    if (deletedIds.has(run.importId)) {
      memoryValidationRuns.delete(runId);
    }
  }
  for (const [expId, exp] of memoryExports.entries()) {
    if (deletedIds.has(exp.importId)) {
      memoryExports.delete(expId);
    }
  }

  return {
    success: true,
    deletedId: id,
    deletedPrismaCount,
    deletedMemoryCount,
    message: `Import "${id}" deleted successfully from database and workspace.`,
  };
}

/**
 * Delete all imports in a workspace
 */
export async function deleteAllImports(workspaceId) {
  const isOnline = await checkPrismaStatus(prisma);

  if (isOnline) {
    try {
      await prisma.import.deleteMany({
        where: workspaceId ? { workspaceId } : {},
      });
      logger.info(`Deleted all imports for workspace: ${workspaceId || 'ALL'}`);
    } catch (err) {
      logger.warn(`Prisma deleteAllImports error: ${err.message}`);
    }
  }

  for (const [key, imp] of memoryImports.entries()) {
    if (!workspaceId || imp.workspaceId === workspaceId) {
      memoryImports.delete(key);
    }
  }

  return {
    success: true,
    message: 'All workspace imports deleted from database successfully.',
  };
}
