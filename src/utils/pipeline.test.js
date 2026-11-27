/**
 * Automated Test Suite: ClientSync End-to-End Migration Pipeline & Dependency Lifecycle
 * 
 * Verifies:
 * 1. 7-step pipeline sequence and stage configurations.
 * 2. Downstream invalidation logic across all lifecycle stages.
 * 3. Export authorization and version synchronization checks.
 * 4. Date format inference and textual month normalization without guessing.
 * 5. Destination CSV export formatting, RFC 4180 escaping, and formula injection protection.
 */

import assert from 'node:assert';
import test from 'node:test';
import {
  PIPELINE_STAGES,
  STAGE_STATUS,
  PIPELINE_STATE,
  createInitialVersions,
  createInitialStageStatuses,
  invalidateDownstream,
  isExportAuthorized,
} from './pipelineLifecycle.js';
import {
  detectPassedDateFormat,
  analyzeDateColumnProfile,
  harmonizeDateValue,
} from './transformationEngine.js';
import { generateMigrationCSV, EXPORT_OPTIONS } from './exportEngine.js';
import { detectSourceSchema } from './schemaDetection.js';

test('1. Pipeline Stages Definition & Order', () => {
  const stages = Object.values(PIPELINE_STAGES);
  assert.strictEqual(stages.length, 7, 'Must have 7 defined migration stages');
  assert.deepStrictEqual(stages, [
    'upload',
    'sourceSchema',
    'destination',
    'mapping',
    'transformation',
    'validation',
    'export',
  ]);

  const initialStatuses = createInitialStageStatuses();
  assert.strictEqual(initialStatuses[PIPELINE_STAGES.UPLOAD], STAGE_STATUS.COMPLETED);
  assert.strictEqual(initialStatuses[PIPELINE_STAGES.SOURCE_SCHEMA], STAGE_STATUS.COMPLETED);
  assert.strictEqual(initialStatuses[PIPELINE_STAGES.DESTINATION], STAGE_STATUS.NOT_STARTED);
  assert.strictEqual(initialStatuses[PIPELINE_STAGES.MAPPING], STAGE_STATUS.NOT_STARTED);
  assert.strictEqual(initialStatuses[PIPELINE_STAGES.TRANSFORMATION], STAGE_STATUS.NOT_STARTED);
  assert.strictEqual(initialStatuses[PIPELINE_STAGES.VALIDATION], STAGE_STATUS.NOT_STARTED);
  assert.strictEqual(initialStatuses[PIPELINE_STAGES.EXPORT], STAGE_STATUS.NOT_STARTED);
});

test('2. Downstream Invalidation Cascade: Source Schema Change', () => {
  const statuses = {
    [PIPELINE_STAGES.UPLOAD]: STAGE_STATUS.COMPLETED,
    [PIPELINE_STAGES.SOURCE_SCHEMA]: STAGE_STATUS.COMPLETED,
    [PIPELINE_STAGES.DESTINATION]: STAGE_STATUS.COMPLETED,
    [PIPELINE_STAGES.MAPPING]: STAGE_STATUS.COMPLETED,
    [PIPELINE_STAGES.TRANSFORMATION]: STAGE_STATUS.COMPLETED,
    [PIPELINE_STAGES.VALIDATION]: STAGE_STATUS.COMPLETED,
    [PIPELINE_STAGES.EXPORT]: STAGE_STATUS.COMPLETED,
  };
  const versions = createInitialVersions();
  const reasons = {};

  // Modifying Source Schema must invalidate Mapping, Transformation, Validation, and Export
  const result = invalidateDownstream(
    PIPELINE_STAGES.SOURCE_SCHEMA,
    'Source column types overridden by user',
    statuses,
    versions,
    reasons
  );

  assert.strictEqual(result.updatedStatuses[PIPELINE_STAGES.UPLOAD], STAGE_STATUS.COMPLETED, 'Upload remains completed');
  assert.strictEqual(result.updatedStatuses[PIPELINE_STAGES.DESTINATION], STAGE_STATUS.COMPLETED, 'Destination choice remains completed');
  assert.strictEqual(result.updatedStatuses[PIPELINE_STAGES.MAPPING], STAGE_STATUS.OUTDATED, 'Mapping must be invalidated');
  assert.strictEqual(result.updatedStatuses[PIPELINE_STAGES.TRANSFORMATION], STAGE_STATUS.OUTDATED, 'Transformation must be invalidated');
  assert.strictEqual(result.updatedStatuses[PIPELINE_STAGES.VALIDATION], STAGE_STATUS.OUTDATED, 'Validation must be invalidated');
  assert.strictEqual(result.updatedStatuses[PIPELINE_STAGES.EXPORT], STAGE_STATUS.OUTDATED, 'Export must be invalidated');
  assert.strictEqual(result.updatedVersions.sourceSchemaVersion, 2, 'Version must be bumped');
});

test('3. Downstream Invalidation Cascade: Transformation Change', () => {
  const statuses = {
    [PIPELINE_STAGES.UPLOAD]: STAGE_STATUS.COMPLETED,
    [PIPELINE_STAGES.SOURCE_SCHEMA]: STAGE_STATUS.COMPLETED,
    [PIPELINE_STAGES.DESTINATION]: STAGE_STATUS.COMPLETED,
    [PIPELINE_STAGES.MAPPING]: STAGE_STATUS.COMPLETED,
    [PIPELINE_STAGES.TRANSFORMATION]: STAGE_STATUS.COMPLETED,
    [PIPELINE_STAGES.VALIDATION]: STAGE_STATUS.COMPLETED,
    [PIPELINE_STAGES.EXPORT]: STAGE_STATUS.COMPLETED,
  };
  const versions = createInitialVersions();

  const result = invalidateDownstream(
    PIPELINE_STAGES.TRANSFORMATION,
    'Cell manually edited at row #5',
    statuses,
    versions,
    {}
  );

  assert.strictEqual(result.updatedStatuses[PIPELINE_STAGES.MAPPING], STAGE_STATUS.COMPLETED, 'Mapping unchanged');
  assert.strictEqual(result.updatedStatuses[PIPELINE_STAGES.TRANSFORMATION], STAGE_STATUS.COMPLETED);
  assert.strictEqual(result.updatedStatuses[PIPELINE_STAGES.VALIDATION], STAGE_STATUS.OUTDATED, 'Validation invalidated');
  assert.strictEqual(result.updatedStatuses[PIPELINE_STAGES.EXPORT], STAGE_STATUS.OUTDATED, 'Export invalidated');
});

test('4. Export Authorization Verification', () => {
  const activeImport = {
    id: 'imp-001',
    stageStatuses: {
      [PIPELINE_STAGES.VALIDATION]: STAGE_STATUS.OUTDATED,
      [PIPELINE_STAGES.EXPORT]: STAGE_STATUS.OUTDATED,
    },
    versions: { mappingVersion: 1, transformationVersion: 1 },
    outdatedReasons: { [PIPELINE_STAGES.VALIDATION]: 'Cell edited' },
  };

  const auth1 = isExportAuthorized(activeImport, null);
  assert.strictEqual(auth1.canExport, false, 'Must block export when validation is outdated');

  // Completed validation with synchronized versions
  activeImport.stageStatuses[PIPELINE_STAGES.VALIDATION] = STAGE_STATUS.COMPLETED;
  const validationResult = {
    mappingVersion: 1,
    transformationVersion: 1,
    summary: { blockedCount: 0, readyCount: 10, warningCount: 1 },
  };

  const auth2 = isExportAuthorized(activeImport, validationResult);
  assert.strictEqual(auth2.canExport, true, 'Must authorize export when validation is fresh and ready');

  // Stale transformation version in validation
  const staleValidation = {
    mappingVersion: 1,
    transformationVersion: 0,
    summary: { blockedCount: 0 },
  };
  const auth3 = isExportAuthorized(activeImport, staleValidation);
  assert.strictEqual(auth3.canExport, false, 'Must block export when validation transformationVersion is stale');
});

test('5. Date Profile Analysis & Harmonization without Guessing', () => {
  const sampleDates = [
    '25-11-2026',
    '15-08-2026',
    '03-Aug-2026', // textual month
    '17-Feb-2026', // textual month
    '11/04/2026',  // ambiguous with different delimiter
    '45980',       // Excel serial
  ];

  const profile = analyzeDateColumnProfile(sampleDates, 'joining_date');
  assert.strictEqual(profile.dominantFormat, 'DD-MM-YYYY');
  assert.strictEqual(profile.textMonthCount, 2, 'Must detect 2 textual months');
  assert.strictEqual(profile.excelSerialCount, 1, 'Must detect 1 Excel serial');
  assert.strictEqual(profile.ambiguousCount, 1, 'Must flag 1 ambiguous date without guessing');

  // Harmonizing textual month to dominant format
  const harmonized1 = harmonizeDateValue('03-Aug-2026', { formatPattern: 'DD-MM-YYYY', delimiter: '-' });
  assert.strictEqual(harmonized1, '03-08-2026', 'Must normalize textual month into DD-MM-YYYY');

  const harmonized2 = harmonizeDateValue('17-Feb-2026', { formatPattern: 'DD-MM-YYYY', delimiter: '-' });
  assert.strictEqual(harmonized2, '17-02-2026');
});

test('6. Destination Migration CSV Generation with Safeguards', () => {
  const targetSchema = {
    id: 'sf-contact',
    name: 'Salesforce Contact',
    fields: [
      { name: 'FirstName', apiName: 'FirstName', label: 'First Name' },
      { name: 'LastName', apiName: 'LastName', label: 'Last Name' },
      { name: 'Email', apiName: 'Email', label: 'Email' },
      { name: 'Customer_Tier__c', apiName: 'Customer_Tier__c', label: 'Customer Tier', isCustom: true },
    ],
  };

  const records = [
    {
      _rowNumber: 1,
      _validationStatus: 'READY',
      FirstName: 'Jeel',
      LastName: 'Kathiria',
      Email: 'jeel@example.com',
      Customer_Tier__c: 'Enterprise',
    },
    {
      _rowNumber: 2,
      _validationStatus: 'READY',
      FirstName: '=cmd|"/C calc"!A0', // Excel Formula Injection candidate!
      LastName: 'O\'Connor, Jr.',      // Comma embedded in field
      Email: 'test@example.com',
      Customer_Tier__c: 'Gold',
    },
  ];

  const exportResult = generateMigrationCSV(records, targetSchema, {
    exportType: EXPORT_OPTIONS.READY_AND_WARNING,
    fileName: 'crm_contacts.csv',
    sanitizeFormulas: true,
  });

  assert.strictEqual(exportResult.exportedCount, 2);
  const csv = exportResult.csvContent;

  // Header must use CRM API names
  assert.ok(csv.includes('FirstName,LastName,Email,Customer_Tier__c'), 'Header must contain destination field API names');
  // Formula injection check: prepends ' to =cmd
  assert.ok(csv.includes("'=cmd"), 'Formula injection must be sanitized with leading quote');
  // RFC 4180 quotation check: "O'Connor, Jr."
  assert.ok(csv.includes('"O\'Connor, Jr."'), 'Values with commas must be wrapped in RFC 4180 quotes');
});
