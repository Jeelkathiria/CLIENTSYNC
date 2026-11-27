/**
 * ClientSync Schema & Mapping Controller
 */

import {
  listDestinationSchemas,
  getDestinationSchemaById,
  createDestinationSchema,
  updateDestinationSchema,
  deleteDestinationSchema,
} from '../repositories/schemaRepository.js';
import {
  listMappingTemplates,
  findTemplateBySignature,
  saveMappingTemplate,
  deleteMappingTemplate,
  saveMappingConfiguration,
  getMappingConfigurationByImportId,
} from '../repositories/mappingRepository.js';
import {
  generateMappingSuggestions,
  validateMappingConfiguration,
} from '../services/mappingEngine.js';
import { successResponse, errorResponse } from '../utils/responseHelper.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * List all available destination schemas (starter templates + custom)
 */
export async function handleListSchemas(req, res, next) {
  try {
    const workspaceId = req.query.workspaceId || req.workspaceId || 'ws-default';
    const schemas = await listDestinationSchemas(workspaceId);

    return successResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Destination schemas retrieved',
      data: schemas,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Get schema by ID
 */
export async function handleGetSchema(req, res, next) {
  try {
    const { id } = req.params;
    const schema = await getDestinationSchemaById(id);

    if (!schema) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.NOT_FOUND,
        message: `Destination schema with ID "${id}" not found`,
      });
    }

    return successResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Schema details retrieved',
      data: schema,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Create custom destination schema
 */
export async function handleCreateSchema(req, res, next) {
  try {
    const { name, description, fields, workspaceId: bodyWs } = req.body;
    const workspaceId = bodyWs || req.workspaceId || 'ws-default';

    if (!name || !name.trim()) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: 'Schema name is required',
      });
    }

    if (!Array.isArray(fields) || fields.length === 0) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: 'Destination schema must contain at least one field',
      });
    }

    const created = await createDestinationSchema({
      workspaceId,
      name,
      description,
      fields,
    });

    return successResponse(res, {
      statusCode: HTTP_STATUS.CREATED,
      message: 'Custom destination schema created',
      data: created,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Update custom destination schema
 */
export async function handleUpdateSchema(req, res, next) {
  try {
    const { id } = req.params;
    const { name, description, fields } = req.body;

    const updated = await updateDestinationSchema(id, { name, description, fields });

    return successResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Schema updated successfully',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Delete custom destination schema
 */
export async function handleDeleteSchema(req, res, next) {
  try {
    const { id } = req.params;
    const result = await deleteDestinationSchema(id);

    return successResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Schema deleted successfully',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Auto-suggest mappings for source columns against a destination schema
 */
export async function handleAutoSuggest(req, res, next) {
  try {
    const { sourceColumns, destinationFields, schemaId } = req.body;

    let targetFields = destinationFields;

    if (!targetFields && schemaId) {
      const schema = await getDestinationSchemaById(schemaId);
      if (schema) {
        targetFields = schema.fields;
      }
    }

    if (!Array.isArray(sourceColumns) || !Array.isArray(targetFields)) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: 'sourceColumns and destinationFields (or schemaId) are required arrays',
      });
    }

    const suggestions = generateMappingSuggestions(sourceColumns, targetFields);

    return successResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Mapping suggestions generated successfully',
      data: {
        suggestions,
        summary: {
          totalSourceColumns: sourceColumns.length,
          highConfidenceCount: suggestions.filter(s => s.confidence === 'High confidence').length,
          mediumConfidenceCount: suggestions.filter(s => s.confidence === 'Medium confidence').length,
          unmappedCount: suggestions.filter(s => s.confidence === 'Unmapped' || s.confidence === 'Low confidence').length,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Validate mapping configuration
 */
export async function handleValidateMapping(req, res, next) {
  try {
    const { mappings, destinationFields, sourceColumns } = req.body;

    if (!Array.isArray(mappings) || !Array.isArray(destinationFields)) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: 'mappings and destinationFields arrays are required for validation',
      });
    }

    const report = validateMappingConfiguration(mappings, destinationFields, sourceColumns || []);

    return successResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: report.isValid ? 'Mapping configuration is valid' : 'Mapping validation detected issues',
      data: report,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * List saved mapping templates
 */
export async function handleListTemplates(req, res, next) {
  try {
    const workspaceId = req.query.workspaceId || req.workspaceId || 'ws-default';
    const templates = await listMappingTemplates(workspaceId);

    return successResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Mapping templates retrieved',
      data: templates,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Check if a template matches a given source schema signature
 */
export async function handleMatchTemplate(req, res, next) {
  try {
    const { sourceSignature, workspaceId: bodyWs } = req.body;
    const workspaceId = bodyWs || req.workspaceId || 'ws-default';

    if (!sourceSignature) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: 'sourceSignature is required',
      });
    }

    const match = await findTemplateBySignature(workspaceId, sourceSignature);

    return successResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: match ? 'Matching template found' : 'No matching template',
      data: {
        hasMatch: !!match,
        template: match,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Save confirmed mapping configuration as a reusable template
 */
export async function handleSaveTemplate(req, res, next) {
  try {
    const { name, description, sourceSignature, destinationSchemaId, mappings, workspaceId: bodyWs } = req.body;
    const workspaceId = bodyWs || req.workspaceId || 'ws-default';

    if (!name || !name.trim()) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: 'Template name is required',
      });
    }

    if (!sourceSignature || !destinationSchemaId || !Array.isArray(mappings)) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: 'sourceSignature, destinationSchemaId, and mappings array are required',
      });
    }

    const saved = await saveMappingTemplate({
      workspaceId,
      name,
      description,
      sourceSignature,
      destinationSchemaId,
      mappings,
    });

    return successResponse(res, {
      statusCode: HTTP_STATUS.CREATED,
      message: 'Mapping template saved successfully',
      data: saved,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Delete mapping template
 */
export async function handleDeleteTemplate(req, res, next) {
  try {
    const { id } = req.params;
    const result = await deleteMappingTemplate(id);

    return successResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Mapping template deleted',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Save active mapping configuration for an import
 */
export async function handleSaveMappingConfig(req, res, next) {
  try {
    const { workspaceId: bodyWs, importId, destinationSchemaId, name, status, mappings } = req.body;
    const workspaceId = bodyWs || req.workspaceId || 'ws-default';

    if (!destinationSchemaId || !Array.isArray(mappings)) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: 'destinationSchemaId and mappings array are required',
      });
    }

    const saved = await saveMappingConfiguration({
      workspaceId,
      importId,
      destinationSchemaId,
      name,
      status: status || 'CONFIRMED',
      mappings,
    });

    return successResponse(res, {
      statusCode: HTTP_STATUS.CREATED,
      message: 'Mapping configuration saved successfully',
      data: saved,
    });
  } catch (err) {
    next(err);
  }
}
