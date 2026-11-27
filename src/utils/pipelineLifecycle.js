/**
 * ClientSync Dependency-Aware Migration Pipeline Lifecycle Engine
 * 
 * Manages the 7-step guided migration lifecycle:
 * 1. Upload
 * 2. Source Schema
 * 3. Destination (Selection, Connection & Discovery)
 * 4. Mapping
 * 5. Transformation
 * 6. Validation
 * 7. Export
 * 
 * Tracks versioning across all stages and automatically invalidates downstream
 * stages whenever an upstream stage configuration changes.
 */

export const PIPELINE_STAGES = {
  UPLOAD: 'upload',
  SOURCE_SCHEMA: 'sourceSchema',
  DESTINATION: 'destination',
  MAPPING: 'mapping',
  TRANSFORMATION: 'transformation',
  VALIDATION: 'validation',
  EXPORT: 'export',
};

export const STAGE_CONFIG = [
  { id: PIPELINE_STAGES.UPLOAD, stepNumber: 1, label: 'CSV Upload', path: '/app/import', shortLabel: 'Upload' },
  { id: PIPELINE_STAGES.SOURCE_SCHEMA, stepNumber: 2, label: 'Source Schema', path: '/app/source-schema', shortLabel: 'Source Schema' },
  { id: PIPELINE_STAGES.DESTINATION, stepNumber: 3, label: 'Destination CRM', path: '/app/destination', shortLabel: 'Destination' },
  { id: PIPELINE_STAGES.MAPPING, stepNumber: 4, label: 'Field Mapping', path: '/app/mapping', shortLabel: 'Mapping' },
  { id: PIPELINE_STAGES.TRANSFORMATION, stepNumber: 5, label: 'Data Transformation', path: '/app/transformations', shortLabel: 'Transform' },
  { id: PIPELINE_STAGES.VALIDATION, stepNumber: 6, label: 'Final Validation', path: '/app/validation', shortLabel: 'Validate' },
  { id: PIPELINE_STAGES.EXPORT, stepNumber: 7, label: 'Migration Review & Export', path: '/app/export', shortLabel: 'Export' },
];

export const STAGE_STATUS = {
  NOT_STARTED: 'not_started',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  NEEDS_ATTENTION: 'needs_attention',
  OUTDATED: 'outdated',
  FAILED: 'failed',
};

export const PIPELINE_STATE = {
  UPLOADED: 'UPLOADED',
  SCHEMA_DETECTED: 'SCHEMA_DETECTED',
  DESTINATION_SELECTED: 'DESTINATION_SELECTED',
  DESTINATION_CONNECTED: 'DESTINATION_CONNECTED',
  DESTINATION_SCHEMA_FETCHED: 'DESTINATION_SCHEMA_FETCHED',
  MAPPING_IN_PROGRESS: 'MAPPING_IN_PROGRESS',
  MAPPING_CONFIRMED: 'MAPPING_CONFIRMED',
  TRANSFORMATION_IN_PROGRESS: 'TRANSFORMATION_IN_PROGRESS',
  TRANSFORMATION_COMPLETED: 'TRANSFORMATION_COMPLETED',
  VALIDATION_IN_PROGRESS: 'VALIDATION_IN_PROGRESS',
  VALIDATION_COMPLETED: 'VALIDATION_COMPLETED',
  READY_TO_EXPORT: 'READY_TO_EXPORT',
  EXPORTED: 'EXPORTED',
  FAILED: 'FAILED',
};

/**
 * Returns default initial versions for a new import dataset.
 */
export function createInitialVersions() {
  return {
    sourceSchemaVersion: 1,
    destinationVersion: 0,
    destinationSchemaVersion: 0,
    mappingVersion: 0,
    transformationVersion: 0,
    validationVersion: 0,
    exportVersion: 0,
  };
}

/**
 * Returns default initial stage statuses for a newly uploaded CSV.
 */
export function createInitialStageStatuses() {
  return {
    [PIPELINE_STAGES.UPLOAD]: STAGE_STATUS.COMPLETED,
    [PIPELINE_STAGES.SOURCE_SCHEMA]: STAGE_STATUS.COMPLETED,
    [PIPELINE_STAGES.DESTINATION]: STAGE_STATUS.NOT_STARTED,
    [PIPELINE_STAGES.MAPPING]: STAGE_STATUS.NOT_STARTED,
    [PIPELINE_STAGES.TRANSFORMATION]: STAGE_STATUS.NOT_STARTED,
    [PIPELINE_STAGES.VALIDATION]: STAGE_STATUS.NOT_STARTED,
    [PIPELINE_STAGES.EXPORT]: STAGE_STATUS.NOT_STARTED,
  };
}

/**
 * Downstream dependency mapping:
 * Identifies which stages depend on a given stage.
 */
const DOWNSTREAM_DEPENDENCIES = {
  [PIPELINE_STAGES.SOURCE_SCHEMA]: [
    PIPELINE_STAGES.MAPPING,
    PIPELINE_STAGES.TRANSFORMATION,
    PIPELINE_STAGES.VALIDATION,
    PIPELINE_STAGES.EXPORT,
  ],
  [PIPELINE_STAGES.DESTINATION]: [
    PIPELINE_STAGES.MAPPING,
    PIPELINE_STAGES.TRANSFORMATION,
    PIPELINE_STAGES.VALIDATION,
    PIPELINE_STAGES.EXPORT,
  ],
  [PIPELINE_STAGES.MAPPING]: [
    PIPELINE_STAGES.TRANSFORMATION,
    PIPELINE_STAGES.VALIDATION,
    PIPELINE_STAGES.EXPORT,
  ],
  [PIPELINE_STAGES.TRANSFORMATION]: [
    PIPELINE_STAGES.VALIDATION,
    PIPELINE_STAGES.EXPORT,
  ],
  [PIPELINE_STAGES.VALIDATION]: [
    PIPELINE_STAGES.EXPORT,
  ],
  [PIPELINE_STAGES.EXPORT]: [],
};

/**
 * Automatically calculates invalidated downstream stages when an upstream stage changes.
 * 
 * @param {string} changedStage - One of PIPELINE_STAGES
 * @param {string} reason - Human-readable explanation of why the change occurred
 * @param {Object} currentStatuses - Current stage statuses object
 * @param {Object} currentVersions - Current versions object
 * @param {Object} currentReasons - Current outdated reasons object
 * @returns {Object} { updatedStatuses, updatedVersions, updatedReasons }
 */
export function invalidateDownstream(
  changedStage,
  reason = 'Upstream configuration changed',
  currentStatuses = {},
  currentVersions = {},
  currentReasons = {}
) {
  const downstream = DOWNSTREAM_DEPENDENCIES[changedStage] || [];
  const updatedStatuses = { ...currentStatuses };
  const updatedReasons = { ...currentReasons };
  const updatedVersions = { ...currentVersions };

  // Increment the version of the changed stage
  const versionKey = `${changedStage}Version`;
  if (updatedVersions[versionKey] !== undefined) {
    updatedVersions[versionKey] = (updatedVersions[versionKey] || 0) + 1;
  }
  if (changedStage === 'destination') {
    updatedVersions.destinationSchemaVersion = (updatedVersions.destinationSchemaVersion || 0) + 1;
  }

  // Mark all previously completed or in-progress downstream stages as OUTDATED
  downstream.forEach(stage => {
    const status = updatedStatuses[stage];
    if (status === STAGE_STATUS.COMPLETED || status === STAGE_STATUS.IN_PROGRESS || status === STAGE_STATUS.NEEDS_ATTENTION) {
      updatedStatuses[stage] = STAGE_STATUS.OUTDATED;
      updatedReasons[stage] = reason;
    }
  });

  return {
    updatedStatuses,
    updatedVersions,
    updatedReasons,
  };
}

/**
 * Validates whether an export is currently authorized or if stale configurations block it.
 */
export function isExportAuthorized(activeImport, validationResult) {
  if (!activeImport) {
    return { canExport: false, reason: 'No active import found.' };
  }

  const { stageStatuses, versions } = activeImport;
  if (!stageStatuses || !versions) {
    return { canExport: true }; // Fallback
  }

  if (stageStatuses[PIPELINE_STAGES.VALIDATION] === STAGE_STATUS.OUTDATED) {
    return {
      canExport: false,
      reason: `Validation is outdated: ${activeImport.outdatedReasons?.[PIPELINE_STAGES.VALIDATION] || 'Upstream data changed'}. Please re-run validation.`,
    };
  }

  if (stageStatuses[PIPELINE_STAGES.VALIDATION] !== STAGE_STATUS.COMPLETED) {
    return {
      canExport: false,
      reason: 'Destination validation has not yet been executed for this dataset.',
    };
  }

  if (validationResult) {
    // Check version synchronization
    if (validationResult.mappingVersion !== undefined && validationResult.mappingVersion !== versions.mappingVersion) {
      return {
        canExport: false,
        reason: 'Validation was run against an older field mapping configuration. Please revalidate.',
      };
    }
    if (validationResult.transformationVersion !== undefined && validationResult.transformationVersion !== versions.transformationVersion) {
      return {
        canExport: false,
        reason: 'Validation was run against an older transformation configuration. Please revalidate.',
      };
    }

    if (validationResult.summary && validationResult.summary.blockedCount > 0) {
      return {
        canExport: false,
        hasBlockedRecords: true,
        reason: `Dataset contains ${validationResult.summary.blockedCount} blocked record(s). Only ready and warning records can be exported safely.`,
      };
    }
  }

  return { canExport: true };
}
