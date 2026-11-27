import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  detectSourceSchema,
  inferValueType,
  DATA_TYPES,
} from './schemaDetection.js';
import {
  calculateFieldMatchScore,
  generateMappingSuggestions,
  validateMappingConfiguration,
  checkTypeCompatibility,
  CONFIDENCE_LEVELS,
} from './mappingEngine.js';

describe('ClientSync CRM Schema Mapping Engine — Comprehensive Unit Tests', () => {

  // ========================================================
  // TEST SUITE 1: Source Schema Detection & Data Type Inference
  // ========================================================
  describe('1. Source Schema Detection', () => {
    it('accurately infers standard, CRM, and formatted data types', () => {
      assert.strictEqual(inferValueType('user@enterprise.com'), DATA_TYPES.EMAIL);
      assert.strictEqual(inferValueType('+1 (555) 019-2834', 'mobile_no'), DATA_TYPES.PHONE);
      assert.strictEqual(inferValueType('9876543210', 'phone'), DATA_TYPES.PHONE);
      assert.strictEqual(inferValueType('2026-11-26'), DATA_TYPES.DATE);
      assert.strictEqual(inferValueType('25-11-2026'), DATA_TYPES.DATE);
      assert.strictEqual(inferValueType('true'), DATA_TYPES.BOOLEAN);
      assert.strictEqual(inferValueType('no'), DATA_TYPES.BOOLEAN);
      assert.strictEqual(inferValueType('1420'), DATA_TYPES.INTEGER);
      assert.strictEqual(inferValueType('$4,999.50'), DATA_TYPES.DECIMAL);
      assert.strictEqual(inferValueType('Jeel Kathiria'), DATA_TYPES.STRING);
    });

    it('detects empty columns, duplicate column headers, and schema signature', () => {
      const headers = ['cust_name', 'cust_email', 'mobile_no', 'empty_field', 'cust_name'];
      const rows = [
        { cust_name: 'Jeel Kathiria', cust_email: 'jeel@gmail.com', mobile_no: '9876543210', empty_field: '' },
        { cust_name: 'Alex Rivera', cust_email: 'alex@corp.com', mobile_no: '+1-555-0199', empty_field: '' },
      ];

      const detected = detectSourceSchema(headers, rows);
      assert.strictEqual(detected.totalRecords, 2);
      assert.strictEqual(detected.totalColumns, 5);

      // Verify empty column detected
      assert.ok(detected.emptyColumns.includes('empty_field'));

      // Verify duplicate column detected
      assert.strictEqual(detected.duplicateColumns.length, 1);
      assert.strictEqual(detected.duplicateColumns[0].name, 'cust_name');

      // Verify schema signature is generated
      assert.ok(detected.schemaSignature.includes('cust_email:Email'));
      assert.ok(detected.schemaSignature.includes('mobile_no:Phone'));
    });
  });

  // ========================================================
  // TEST SUITE 2: Multi-Signal Automatic Mapping Engine
  // ========================================================
  describe('2. Automatic Mapping & Alias Dictionary', () => {
    const destinationFields = [
      { id: '1', name: 'FirstName', label: 'First Name', dataType: 'String', isRequired: false },
      { id: '2', name: 'LastName', label: 'Last Name', dataType: 'String', isRequired: true },
      { id: '3', name: 'Email', label: 'Email', dataType: 'Email', isRequired: true },
      { id: '4', name: 'Phone', label: 'Phone', dataType: 'Phone', isRequired: false },
      { id: '5', name: 'CreatedDate', label: 'Created Date', dataType: 'Date', isRequired: false },
      { id: '6', name: 'AccountName', label: 'Company / Account', dataType: 'String', isRequired: false },
    ];

    it('maps exact and case-insensitive names with High confidence', () => {
      const sourceCol = { name: 'email', detectedType: 'Email', sampleValues: ['test@domain.com'] };
      const destField = destinationFields.find(f => f.name === 'Email');

      const match = calculateFieldMatchScore(sourceCol, destField);
      assert.ok(match.score >= 0.85);
      assert.strictEqual(match.confidence, CONFIDENCE_LEVELS.HIGH);
      assert.strictEqual(match.isCompatible, true);
    });

    it('recognizes common CRM aliases: cust_name, cust_email, mobile_no, joining_date', () => {
      const sourceColumns = [
        { name: 'cust_name', detectedType: 'String', sampleValues: ['Jeel Kathiria'] },
        { name: 'cust_email', detectedType: 'Email', sampleValues: ['jeel@gmail.com'] },
        { name: 'mobile_no', detectedType: 'Phone', sampleValues: ['9876543210'] },
        { name: 'joining_date', detectedType: 'Date', sampleValues: ['2026-11-25'] },
        { name: 'company', detectedType: 'String', sampleValues: ['Acme Corp'] },
        { name: 'unrelated_xyz', detectedType: 'String', sampleValues: ['Arbitrary string'] },
      ];

      const suggestions = generateMappingSuggestions(sourceColumns, destinationFields);

      // cust_email -> Email
      const emailSug = suggestions.find(s => s.sourceColumn === 'cust_email');
      assert.strictEqual(emailSug.destinationField, 'Email');
      assert.strictEqual(emailSug.confidence, CONFIDENCE_LEVELS.HIGH);

      // mobile_no -> Phone
      const phoneSug = suggestions.find(s => s.sourceColumn === 'mobile_no');
      assert.strictEqual(phoneSug.destinationField, 'Phone');
      assert.strictEqual(phoneSug.confidence, CONFIDENCE_LEVELS.HIGH);

      // joining_date -> CreatedDate
      const dateSug = suggestions.find(s => s.sourceColumn === 'joining_date');
      assert.strictEqual(dateSug.destinationField, 'CreatedDate');

      // company -> AccountName
      const compSug = suggestions.find(s => s.sourceColumn === 'company');
      assert.strictEqual(compSug.destinationField, 'AccountName');

      // Extra unmapped source column is NOT dropped
      const extraSug = suggestions.find(s => s.sourceColumn === 'unrelated_xyz');
      assert.ok(extraSug.confidence === CONFIDENCE_LEVELS.UNMAPPED || extraSug.confidence === CONFIDENCE_LEVELS.LOW);
    });

    it('safely handles ambiguous suggestions and does not auto-approve them', () => {
      const ambiguousDestFields = [
        { id: 'p1', name: 'telephone1', label: 'Telephone 1', dataType: 'Phone' },
        { id: 'p2', name: 'telephone2', label: 'Telephone 2', dataType: 'Phone' },
      ];
      const sourceCol = { name: 'telephone', detectedType: 'Phone', sampleValues: ['+15550199'] };

      const suggestions = generateMappingSuggestions([sourceCol], ambiguousDestFields);
      assert.strictEqual(suggestions.length, 1);
      assert.strictEqual(suggestions[0].isAmbiguous, true);
      assert.strictEqual(suggestions[0].status, 'needs_review');
    });

    it('penalizes incompatible data types and generates warnings', () => {
      const compatibility = checkTypeCompatibility('Date', 'Integer');
      assert.strictEqual(compatibility.isCompatible, false);
      assert.ok(compatibility.penalty > 0.5);

      const sourceCol = { name: 'created_date', detectedType: 'Date', sampleValues: ['2026-11-25'] };
      const destField = { name: 'lead_count', label: 'Lead Count', dataType: 'Integer' };

      const match = calculateFieldMatchScore(sourceCol, destField);
      assert.strictEqual(match.isCompatible, false);
      assert.ok(match.score < 0.50);
    });
  });

  // ========================================================
  // TEST SUITE 3: Mapping Rules & Conflict Resolution
  // ========================================================
  describe('3. Mapping Configuration Validation & Conflicts', () => {
    const destFields = [
      { id: '1', name: 'LastName', label: 'Last Name', dataType: 'String', isRequired: true },
      { id: '2', name: 'Email', label: 'Email', dataType: 'Email', isRequired: true },
      { id: '3', name: 'Phone', label: 'Phone', dataType: 'Phone', isRequired: false },
      { id: '4', name: 'LeadStatus', label: 'Lead Status', dataType: 'String', isRequired: true, defaultValue: 'New' },
    ];

    it('flags duplicate destination field collisions as blocking errors', () => {
      const mappingsWithCollision = [
        { sourceColumn: 'primary_email', destinationField: 'Email', sourceType: 'Email', destinationType: 'Email' },
        { sourceColumn: 'work_email', destinationField: 'Email', sourceType: 'Email', destinationType: 'Email' }, // Collision!
        { sourceColumn: 'surname', destinationField: 'LastName', sourceType: 'String', destinationType: 'String' },
      ];

      const report = validateMappingConfiguration(mappingsWithCollision, destFields);
      assert.strictEqual(report.isValid, false);
      assert.strictEqual(report.duplicateCollisions.length, 1);
      assert.strictEqual(report.duplicateCollisions[0].destinationField, 'Email');
      assert.deepStrictEqual(report.duplicateCollisions[0].sourceColumns, ['primary_email', 'work_email']);
    });

    it('flags missing required destination fields that lack default values', () => {
      const mappingsMissingRequired = [
        { sourceColumn: 'email_address', destinationField: 'Email', sourceType: 'Email', destinationType: 'Email' },
        // Missing required 'LastName'!
        // Note: 'LeadStatus' is required but HAS a defaultValue 'New', so it should NOT be flagged as missing.
      ];

      const report = validateMappingConfiguration(mappingsMissingRequired, destFields);
      assert.strictEqual(report.isValid, false);
      assert.strictEqual(report.unmappedRequiredFields.length, 1);
      assert.strictEqual(report.unmappedRequiredFields[0].name, 'LastName');
    });

    it('passes validation when all required fields are mapped or defaulted without collisions', () => {
      const validMappings = [
        { sourceColumn: 'cust_surname', destinationField: 'LastName', sourceType: 'String', destinationType: 'String' },
        { sourceColumn: 'cust_email', destinationField: 'Email', sourceType: 'Email', destinationType: 'Email' },
        { sourceColumn: 'contact_phone', destinationField: 'Phone', sourceType: 'Phone', destinationType: 'Phone' },
      ];

      const report = validateMappingConfiguration(validMappings, destFields);
      assert.strictEqual(report.isValid, true);
      assert.strictEqual(report.errors.length, 0);
      assert.strictEqual(report.stats.mappedColumnsCount, 3);
    });
  });
});
