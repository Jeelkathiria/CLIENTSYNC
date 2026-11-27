/**
 * ClientSync Validation Controller (Phase 3C)
 */

import { validateTransformedRecords } from '../services/destinationValidator.js';
import { generateValidationReportCSV } from '../services/exportEngine.js';
import { saveValidationRun, getValidationRunByImportId } from '../repositories/validationRepository.js';
import { successResponse, errorResponse } from '../utils/responseHelper.js';
import { HTTP_STATUS } from '../utils/constants.js';

export async function handleRunValidation(req, res, next) {
  try {
    const { importId } = req.params;
    const { destinationSchema, activeMappings = [], records = [], options = {}, workspaceId: bodyWorkspaceId } = req.body;
    const workspaceId = bodyWorkspaceId || req.workspaceId || 'ws-default';

    if (!destinationSchema || !Array.isArray(destinationSchema.fields)) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: 'Destination schema with fields array is required for validation.',
      });
    }

    if (!Array.isArray(records) || records.length === 0) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: 'Records array is required for validation.',
      });
    }

    // Execute Destination Schema Validation
    const validationResult = validateTransformedRecords(
      records,
      destinationSchema,
      activeMappings,
      options
    );

    // Persist validation execution
    const saved = await saveValidationRun({
      workspaceId,
      importId,
      destinationSchemaId: destinationSchema.id,
      status: validationResult.isMigrationReady ? 'READY' : (validationResult.summary.blockedCount > 0 ? 'BLOCKED' : 'WARNING'),
      summary: validationResult.summary,
      records: validationResult.validatedRecords,
      schemaIssues: validationResult.schemaIssues,
    });

    return successResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: validationResult.isMigrationReady
        ? 'Validation successful. Dataset is migration-ready.'
        : `Validation completed with ${validationResult.summary.blockedCount} blocked records.`,
      data: {
        runId: saved.id,
        isMigrationReady: validationResult.isMigrationReady,
        summary: validationResult.summary,
        schemaIssues: validationResult.schemaIssues,
        errorsByField: validationResult.errorsByField,
        warningsByField: validationResult.warningsByField,
        sampleRecords: validationResult.validatedRecords.slice(0, 10),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function handleGetValidation(req, res, next) {
  try {
    const { importId } = req.params;
    const workspaceId = req.query.workspaceId || req.workspaceId || 'ws-default';

    const run = await getValidationRunByImportId(importId, workspaceId);
    if (!run) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.NOT_FOUND,
        message: `No validation run found for import ${importId}.`,
      });
    }

    return successResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Validation run retrieved successfully',
      data: run,
    });
  } catch (err) {
    next(err);
  }
}

export async function handleGetValidationRecords(req, res, next) {
  try {
    const { importId } = req.params;
    const workspaceId = req.query.workspaceId || req.workspaceId || 'ws-default';
    const { status, search, page = 1, limit = 50 } = req.query;

    const run = await getValidationRunByImportId(importId, workspaceId);
    if (!run || !run.records) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.NOT_FOUND,
        message: `Validation records not found for import ${importId}.`,
      });
    }

    let records = run.records;

    // Filter by status
    if (status && status !== 'all') {
      if (status.toUpperCase() === 'DUPLICATES') {
        records = records.filter(r => r._isDuplicate);
      } else {
        records = records.filter(r => r._validationStatus === status.toUpperCase());
      }
    }

    // Filter by search
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      records = records.filter(r => {
        return Object.values(r).some(v => String(v).toLowerCase().includes(q));
      });
    }

    const total = records.length;
    const p = Math.max(1, parseInt(page, 10));
    const lim = Math.max(1, parseInt(limit, 10));
    const start = (p - 1) * lim;
    const paginated = records.slice(start, start + lim);

    return successResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Records retrieved successfully',
      data: {
        total,
        page: p,
        limit: lim,
        totalPages: Math.ceil(total / lim),
        records: paginated,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function handleGetRecordDetail(req, res, next) {
  try {
    const { importId, recordId } = req.params;
    const workspaceId = req.query.workspaceId || req.workspaceId || 'ws-default';

    const run = await getValidationRunByImportId(importId, workspaceId);
    if (!run || !run.records) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.NOT_FOUND,
        message: `Validation records not found for import ${importId}.`,
      });
    }

    const record = run.records.find(
      r => r._recordId === recordId || String(r._rowNumber) === recordId || r.id === recordId
    );

    if (!record) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.NOT_FOUND,
        message: `Record ${recordId} not found in validation run.`,
      });
    }

    return successResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Record retrieved successfully',
      data: record,
    });
  } catch (err) {
    next(err);
  }
}

export async function handleDownloadValidationReport(req, res, next) {
  try {
    const { importId } = req.params;
    const workspaceId = req.query.workspaceId || req.workspaceId || 'ws-default';

    const run = await getValidationRunByImportId(importId, workspaceId);
    if (!run) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.NOT_FOUND,
        message: `Validation run not found for import ${importId}.`,
      });
    }

    const reportCsv = generateValidationReportCSV(
      {
        summary: run.summary,
        schemaIssues: run.schemaIssues || [],
        validatedRecords: run.records || [],
        isMigrationReady: run.status === 'READY',
      },
      {
        fileName: `import_${importId}.csv`,
        schemaName: run.destinationSchemaId || 'Target CRM',
      }
    );

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="validation_report_${importId}.csv"`);
    return res.status(HTTP_STATUS.OK).send(reportCsv);
  } catch (err) {
    next(err);
  }
}
