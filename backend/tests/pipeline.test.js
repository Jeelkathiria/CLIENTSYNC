import assert from 'node:assert';
import {
  PIPELINE_STAGES,
  STAGE_STATUS,
  PIPELINE_STATE,
  createInitialVersions,
  createInitialStageStatuses,
  invalidateDownstream,
  isExportAuthorized,
} from '../src/services/pipelineLifecycle.js';

async function runPipelineTests() {
  console.log('\n--- [TEST SUITE] ClientSync Backend Migration Pipeline Lifecycle ---');

  // Test 1: Stage constants and initial status creation
  console.log('Test 1: Pipeline initial stages and version tracking...');
  const versions = createInitialVersions();
  assert.strictEqual(versions.sourceSchemaVersion, 1);
  assert.strictEqual(versions.destinationSchemaVersion, 0);
  assert.strictEqual(versions.validationVersion, 0);

  const statuses = createInitialStageStatuses();
  assert.strictEqual(statuses[PIPELINE_STAGES.UPLOAD], STAGE_STATUS.COMPLETED);
  assert.strictEqual(statuses[PIPELINE_STAGES.SOURCE_SCHEMA], STAGE_STATUS.COMPLETED);
  assert.strictEqual(statuses[PIPELINE_STAGES.DESTINATION], STAGE_STATUS.NOT_STARTED);
  assert.strictEqual(statuses[PIPELINE_STAGES.VALIDATION], STAGE_STATUS.NOT_STARTED);
  console.log('✓ Stage constants and version initializers passed');

  // Test 2: Downstream invalidation for destination change
  console.log('Test 2: Downstream invalidation when destination schema changes...');
  const readyStatuses = {
    [PIPELINE_STAGES.UPLOAD]: STAGE_STATUS.COMPLETED,
    [PIPELINE_STAGES.SOURCE_SCHEMA]: STAGE_STATUS.COMPLETED,
    [PIPELINE_STAGES.DESTINATION]: STAGE_STATUS.COMPLETED,
    [PIPELINE_STAGES.MAPPING]: STAGE_STATUS.COMPLETED,
    [PIPELINE_STAGES.TRANSFORMATION]: STAGE_STATUS.COMPLETED,
    [PIPELINE_STAGES.VALIDATION]: STAGE_STATUS.COMPLETED,
    [PIPELINE_STAGES.EXPORT]: STAGE_STATUS.COMPLETED,
  };

  const invDest = invalidateDownstream(
    PIPELINE_STAGES.DESTINATION,
    'Switched target object to Salesforce Contact',
    readyStatuses,
    versions,
    {}
  );

  assert.strictEqual(invDest.updatedStatuses[PIPELINE_STAGES.MAPPING], STAGE_STATUS.OUTDATED);
  assert.strictEqual(invDest.updatedStatuses[PIPELINE_STAGES.TRANSFORMATION], STAGE_STATUS.OUTDATED);
  assert.strictEqual(invDest.updatedStatuses[PIPELINE_STAGES.VALIDATION], STAGE_STATUS.OUTDATED);
  assert.strictEqual(invDest.updatedStatuses[PIPELINE_STAGES.EXPORT], STAGE_STATUS.OUTDATED);
  assert.strictEqual(invDest.updatedVersions.destinationVersion, 1);
  console.log('✓ Destination invalidation cascade passed');

  // Test 3: Export authorization gate
  console.log('Test 3: Stale validation prevents export authorization...');
  const mockImport = {
    stageStatuses: invDest.updatedStatuses,
    versions: invDest.updatedVersions,
    outdatedReasons: invDest.updatedReasons,
  };

  const gateResult = isExportAuthorized(mockImport, null);
  assert.strictEqual(gateResult.canExport, false);
  assert.ok(gateResult.reason.includes('outdated'), 'Reason must cite outdated validation');
  console.log('✓ Export authorization gate passed');

  // Test 4: Up-to-date validation authorizes export
  console.log('Test 4: Synchronized validation authorizes export...');
  const validStatuses = {
    ...readyStatuses,
    [PIPELINE_STAGES.VALIDATION]: STAGE_STATUS.COMPLETED,
  };
  const validImport = {
    stageStatuses: validStatuses,
    versions: { mappingVersion: 2, transformationVersion: 1 },
  };
  const freshValidation = {
    mappingVersion: 2,
    transformationVersion: 1,
    summary: { blockedCount: 0 },
  };
  const authorized = isExportAuthorized(validImport, freshValidation);
  assert.strictEqual(authorized.canExport, true);
  console.log('✓ Synchronized validation export authorization passed');

  console.log('\n--- All Backend Migration Pipeline Tests Passed (4/4) ---\n');
}

runPipelineTests().catch(err => {
  console.error('Test failure:', err);
  process.exit(1);
});
