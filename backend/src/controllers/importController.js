import {
  checkDuplicateImport,
  saveImportMeta,
  getImportById,
  getAllImports,
  deleteImportById,
  deleteAllImports,
} from '../repositories/importRepository.js';
import { successResponse, errorResponse } from '../utils/responseHelper.js';
import { HTTP_STATUS } from '../utils/constants.js';

export async function handleCheckDuplicate(req, res, next) {
  try {
    const { fileName, fileHash, fileSize, workspaceId: bodyWorkspaceId } = req.body;
    const workspaceId = bodyWorkspaceId || req.workspaceId || 'ws-default';

    if (!fileName) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: 'fileName is required for duplicate check',
      });
    }

    const result = await checkDuplicateImport({
      workspaceId,
      fileName,
      fileHash,
    });

    return successResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: result.isDuplicate ? 'Duplicate upload detected' : 'File is unique',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function handleSaveImport(req, res, next) {
  try {
    const { id, fileName, fileHash, fileSize, totalRows, totalColumns, status, workspaceId: bodyWorkspaceId } = req.body;
    const workspaceId = bodyWorkspaceId || req.workspaceId || 'ws-default';

    // Strict duplicate check before saving import
    const dupCheck = await checkDuplicateImport({ workspaceId, fileName, fileHash });
    if (dupCheck.isDuplicate) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.CONFLICT,
        message: 'Upload blocked: This CSV file already exists in the workspace.',
        data: dupCheck,
      });
    }

    const saved = await saveImportMeta({
      id,
      workspaceId,
      uploadedBy: req.userId || 'system',
      originalFileName: fileName,
      fileHash,
      fileSize,
      totalRows,
      totalColumns,
      status,
    });

    return successResponse(res, {
      statusCode: HTTP_STATUS.CREATED,
      message: 'Import metadata registered successfully',
      data: saved,
    });
  } catch (err) {
    next(err);
  }
}

export async function handleGetImports(req, res, next) {
  try {
    const workspaceId = req.query.workspaceId || req.workspaceId;
    const imports = await getAllImports(workspaceId);

    return successResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Imports retrieved successfully',
      data: imports,
    });
  } catch (err) {
    next(err);
  }
}

export async function handleGetImportById(req, res, next) {
  try {
    const { id } = req.params;
    const workspaceId = req.query.workspaceId || req.workspaceId;
    const imp = await getImportById(id, workspaceId);

    if (!imp) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.NOT_FOUND,
        message: `Import with id "${id}" not found`,
      });
    }

    return successResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Import retrieved successfully',
      data: imp,
    });
  } catch (err) {
    next(err);
  }
}

export async function handleDeleteImport(req, res, next) {
  try {
    const { id } = req.params;
    const workspaceId = req.query.workspaceId || req.body?.workspaceId || req.workspaceId;

    if (!id) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: 'Import id is required for deletion',
      });
    }

    const result = await deleteImportById(id, workspaceId);

    return successResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: `Import "${id}" deleted from database and workspace successfully`,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function handleDeleteAllImports(req, res, next) {
  try {
    const workspaceId = req.query.workspaceId || req.body?.workspaceId || req.workspaceId;
    const result = await deleteAllImports(workspaceId);

    return successResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'All workspace imports deleted from database successfully',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}
