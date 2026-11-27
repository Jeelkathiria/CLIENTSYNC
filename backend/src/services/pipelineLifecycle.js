/**
 * ClientSync Dependency-Aware Migration Pipeline Lifecycle Engine (Backend Service)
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

  const versionKey = `${changedStage}Version`;
  if (updatedVersions[versionKey] !== undefined) {
    updatedVersions[versionKey] = (updatedVersions[versionKey] || 0) + 1;
  }
  if (changedStage === 'destination') {
    updatedVersions.destinationSchemaVersion = (updatedVersions.destinationSchemaVersion || 0) + 1;
  }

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

export function isExportAuthorized(activeImport, validationResult) {
  if (!activeImport) {
    return { canExport: false, reason: 'No active import found.' };
  }

  const { stageStatuses, versions } = activeImport;
  if (!stageStatuses || !versions) {
    return { canExport: true };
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
        reason: `Dataset contains ${validationResult.summary.blockedCount} blocked record(s).`,
      };
    }
  }

  return { canExport: true };
}
