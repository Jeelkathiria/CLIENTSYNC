/**
 * ClientSync Export Controller (Phase 3C)
 */

import { generateMigrationCSV, EXPORT_OPTIONS } from '../services/exportEngine.js';
import { saveExport, getExportById, getExportsByImportId } from '../repositories/exportRepository.js';
import { getValidationRunByImportId } from '../repositories/validationRepository.js';
import { successResponse, errorResponse } from '../utils/responseHelper.js';
import { HTTP_STATUS } from '../utils/constants.js';

export async function handleExportPreview(req, res, next) {
  try {
    const { importId } = req.params;
    const workspaceId = req.query.workspaceId || req.workspaceId || 'ws-default';
    const exportType = req.query.exportType || EXPORT_OPTIONS.READY_AND_WARNING;

    const validationRun = await getValidationRunByImportId(importId, workspaceId);
    if (!validationRun || !validationRun.records) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.NOT_FOUND,
        message: `No validated records available for import ${importId}. Run validation first.`,
      });
    }

    const records = validationRun.records;
    let readyCount = 0;
    let warningCount = 0;
    let blockedCount = 0;

    records.forEach(r => {
      if (r._validationStatus === 'READY') readyCount++;
      else if (r._validationStatus === 'WARNING') warningCount++;
      else if (r._validationStatus === 'BLOCKED') blockedCount++;
    });

    let exportableCount = 0;
    if (exportType === EXPORT_OPTIONS.READY_AND_WARNING) {
      exportableCount = readyCount + warningCount;
    } else if (exportType === EXPORT_OPTIONS.READY_ONLY) {
      exportableCount = readyCount;
    } else {
      exportableCount = records.length;
    }

    return successResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Export preview calculated',
      data: {
        importId,
        exportType,
        totalRecords: records.length,
        exportableCount,
        excludedCount: records.length - exportableCount,
        readyCount,
        warningCount,
        blockedCount,
        sampleRecords: records.slice(0, 5),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function handleGenerateExport(req, res, next) {
  try {
    const { importId } = req.params;
    const {
      destinationSchema,
      records: bodyRecords,
      exportType = EXPORT_OPTIONS.READY_AND_WARNING,
      fileName,
      workspaceId: bodyWorkspaceId,
    } = req.body;
    const workspaceId = bodyWorkspaceId || req.workspaceId || 'ws-default';

    let records = bodyRecords;
    let schema = destinationSchema;

    // If records or schema were not provided in body, load from latest validation run
    if (!records || records.length === 0 || !schema) {
      const validationRun = await getValidationRunByImportId(importId, workspaceId);
      if (!validationRun || !validationRun.records) {
        return errorResponse(res, {
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: `Validation records not found for import ${importId}. Run validation before exporting.`,
        });
      }
      records = validationRun.records;
      if (!schema && validationRun.destinationSchema) {
        schema = validationRun.destinationSchema;
      }
    }

    if (!schema || !Array.isArray(schema.fields)) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: 'Destination CRM schema with fields is required for export.',
      });
    }

    // Generate CSV using Export Engine
    const exportResult = generateMigrationCSV(records, schema, {
      exportType,
      fileName: fileName || `clientsync_${importId}`,
      sanitizeFormulas: true,
    });

    // Save export record
    const saved = await saveExport({
      workspaceId,
      importId,
      exportType,
      fileName: exportResult.fileName,
      fileSize: Buffer.byteLength(exportResult.csvContent, 'utf-8'),
      totalRecords: exportResult.totalRecords,
      exportedRecords: exportResult.exportedCount,
      excludedRecords: exportResult.excludedCount,
      csvContent: exportResult.csvContent,
      downloadUrl: `/api/exports/${importId}/download`,
    });

    return successResponse(res, {
      statusCode: HTTP_STATUS.CREATED,
      message: `Export generated: ${exportResult.exportedCount} records ready.`,
      data: {
        exportId: saved.id,
        fileName: exportResult.fileName,
        totalRecords: exportResult.totalRecords,
        exportedCount: exportResult.exportedCount,
        excludedCount: exportResult.excludedCount,
        downloadUrl: `/api/exports/${saved.id}/download`,
        csvPreview: exportResult.csvContent.split('\r\n').slice(0, 10).join('\n'),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function handleDownloadExport(req, res, next) {
  try {
    const { exportId } = req.params;
    const workspaceId = req.query.workspaceId || req.workspaceId || null;

    const exp = await getExportById(exportId, workspaceId);
    if (!exp) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.NOT_FOUND,
        message: `Export file with ID ${exportId} not found.`,
      });
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${exp.fileName}"`);
    return res.status(HTTP_STATUS.OK).send(exp.csvContent || '');
  } catch (err) {
    next(err);
  }
}

export async function handleListExports(req, res, next) {
  try {
    const { importId } = req.params;
    const workspaceId = req.query.workspaceId || req.workspaceId || 'ws-default';

    const exportsList = await getExportsByImportId(importId, workspaceId);
    return successResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Exports retrieved successfully',
      data: exportsList,
    });
  } catch (err) {
    next(err);
  }
}
