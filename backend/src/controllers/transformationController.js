/**
 * ClientSync Transformation Controller
 */

import { executeTransformationPipeline } from '../services/transformationEngine.js';
import { saveTransformationJob, getTransformationJobByImportId } from '../repositories/transformationRepository.js';
import { successResponse, errorResponse } from '../utils/responseHelper.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * Execute transformation preview on provided records and rules
 */
export async function handleExecutePreview(req, res, next) {
  try {
    const { rows, mappings, fieldRules, options } = req.body;

    if (!Array.isArray(rows)) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: 'rows array is required for transformation preview',
      });
    }

    if (!Array.isArray(mappings)) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: 'mappings array is required for transformation preview',
      });
    }

    const result = executeTransformationPipeline({
      rows,
      mappings,
      fieldRules: fieldRules || {},
      options: options || {},
    });

    return successResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Transformation pipeline executed successfully',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Save transformation execution job
 */
export async function handleSaveTransformation(req, res, next) {
  try {
    const { workspaceId: bodyWs, importId, rulesApplied, errorsSummary, stats, status } = req.body;
    const workspaceId = bodyWs || req.workspaceId || 'ws-default';

    if (!importId) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: 'importId is required to save transformation job',
      });
    }

    const saved = await saveTransformationJob({
      workspaceId,
      importId,
      rulesApplied: rulesApplied || {},
      errorsSummary: errorsSummary || [],
      stats: stats || {},
      status: status || 'COMPLETED',
    });

    return successResponse(res, {
      statusCode: HTTP_STATUS.CREATED,
      message: 'Transformation execution record saved',
      data: saved,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Get transformation job for an import
 */
export async function handleGetTransformation(req, res, next) {
  try {
    const { importId } = req.params;
    const job = await getTransformationJobByImportId(importId);

    if (!job) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.NOT_FOUND,
        message: `No transformation job found for import "${importId}"`,
      });
    }

    return successResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Transformation job retrieved',
      data: job,
    });
  } catch (err) {
    next(err);
  }
}
