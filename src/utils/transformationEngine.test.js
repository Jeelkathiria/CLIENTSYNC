import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { parseCSV } from './csvParser.js';
import {
  TRANSFORMATION_TYPES,
  toTitleCase,
  transformDate,
  cleanNumericString,
  transformInteger,
  transformDecimal,
  transformBoolean,
  transformPhone,
  applyFieldTransformations,
  executeTransformationPipeline,
  detectPassedDateFormat,
  parseDateComponents,
  formatDateToPattern,
  harmonizeDateValue,
} from './transformationEngine.js';

describe('ClientSync Data Transformation Engine — Comprehensive Tests (Phase 3B)', () => {

  // 1. String Transformations
  describe('1. String Cleanup & Transformations', () => {
    it('trims leading and trailing spaces', () => {
      const res = applyFieldTransformations('   Jeel Kathiria   ', [
        { type: TRANSFORMATION_TYPES.TRIM, enabled: true },
      ]);
      assert.strictEqual(res.value, 'Jeel Kathiria');
      assert.strictEqual(res.isChanged, true);
    });

    it('converts to uppercase, lowercase, and title case', () => {
      const upper = applyFieldTransformations('alex rivera', [
        { type: TRANSFORMATION_TYPES.UPPERCASE, enabled: true },
      ]);
      assert.strictEqual(upper.value, 'ALEX RIVERA');

      const lower = applyFieldTransformations('ALEX RIVERA', [
        { type: TRANSFORMATION_TYPES.LOWERCASE, enabled: true },
      ]);
      assert.strictEqual(lower.value, 'alex rivera');

      const title = applyFieldTransformations('maria garcia', [
        { type: TRANSFORMATION_TYPES.TITLECASE, enabled: true },
      ]);
      assert.strictEqual(title.value, 'Maria Garcia');
    });

    it('replaces specified text and converts empty strings to null', () => {
      const replaced = applyFieldTransformations('Acme Corp LLC', [
        { type: TRANSFORMATION_TYPES.REPLACE, find: ' LLC', replaceWith: ' Inc.', enabled: true },
      ]);
      assert.strictEqual(replaced.value, 'Acme Corp Inc.');

      const emptyNull = applyFieldTransformations('   ', [
        { type: TRANSFORMATION_TYPES.EMPTY_TO_NULL, enabled: true },
      ]);
      assert.strictEqual(emptyNull.value, null);
    });
  });

  // 2. Date Format Conversions & Ambiguity
  describe('2. Date Format Conversion & Ambiguity Handling', () => {
    it('converts DD-MM-YYYY, DD/MM/YYYY, and YYYY/MM/DD to YYYY-MM-DD', () => {
      const d1 = transformDate('25-11-2026', { inputFormat: 'DD-MM-YYYY' });
      assert.strictEqual(d1.value, '2026-11-25');
      assert.strictEqual(d1.error, null);

      const d2 = transformDate('25/11/2026', { inputFormat: 'DD/MM/YYYY' });
      assert.strictEqual(d2.value, '2026-11-25');
      assert.strictEqual(d2.error, null);

      const d3 = transformDate('2026/11/25', { inputFormat: 'YYYY/MM/DD' });
      assert.strictEqual(d3.value, '2026-11-25');
      assert.strictEqual(d3.error, null);
    });

    it('transforms dates with month names (03-Aug-2026, 17-Feb-2026, 07-Sep-2025) automatically to numeric ISO', () => {
      const dAug = transformDate('03-Aug-2026');
      assert.strictEqual(dAug.value, '2026-08-03');
      assert.strictEqual(dAug.error, null);

      const dFeb = transformDate('17-Feb-2026');
      assert.strictEqual(dFeb.value, '2026-02-17');
      assert.strictEqual(dFeb.error, null);

      const dSep = transformDate('07-Sep-2025');
      assert.strictEqual(dSep.value, '2025-09-07');
      assert.strictEqual(dSep.error, null);

      const dFullMonth = transformDate('August 3, 2026');
      assert.strictEqual(dFullMonth.value, '2026-08-03');
      assert.strictEqual(dFullMonth.error, null);
    });

    it('transforms numeric dates (Excel serial date 45872, compact 8-digit date 20260803) automatically to numeric ISO', () => {
      const dExcel = transformDate('45872');
      assert.strictEqual(dExcel.value, '2025-08-03');
      assert.strictEqual(dExcel.error, null);

      const dCompact = transformDate('20260803');
      assert.strictEqual(dCompact.value, '2026-08-03');
      assert.strictEqual(dCompact.error, null);
    });

    it('detects ambiguous dates and returns a warning when input format is auto', () => {
      const ambiguous = transformDate('05/06/2026', { inputFormat: 'auto' });
      assert.strictEqual(ambiguous.value, '2026-06-05');
      assert.ok(ambiguous.warning !== null, 'Should produce ambiguity warning');
      assert.ok(ambiguous.warning.includes('Ambiguous date'));

      // When format is explicitly selected, warning is cleared
      const explicit = transformDate('05/06/2026', { inputFormat: 'DD/MM/YYYY' });
      assert.strictEqual(explicit.value, '2026-06-05');
      assert.strictEqual(explicit.warning, null);
    });

    it('detects which format passed dates use and changes error dates to match that exact format', () => {
      const columnDates = [
        '25-11-2026', // Valid passed date proving DD-MM-YYYY order and '-' delimiter
        '03-Aug-2026', // Error date with month name
        '17-Feb-2026', // Error date with month name
        '07-Sep-2025', // Error date with month name
        '11/04/2026',  // Slash delimiter date
        '08-12-2025',  // Both <= 12
        '45872',       // Excel serial date
      ];

      // 1. Check which format passed dates are
      const detected = detectPassedDateFormat(columnDates);
      assert.strictEqual(detected.order, 'DD-MM-YYYY');
      assert.strictEqual(detected.delimiter, '-');
      assert.strictEqual(detected.formatPattern, 'DD-MM-YYYY');
      assert.strictEqual(detected.hasStrongSignal, true);

      // 2. Change the error dates to that format
      const fixedAug = harmonizeDateValue('03-Aug-2026', detected);
      assert.strictEqual(fixedAug, '03-08-2026');

      const fixedFeb = harmonizeDateValue('17-Feb-2026', detected);
      assert.strictEqual(fixedFeb, '17-02-2026');

      const fixedSep = harmonizeDateValue('07-Sep-2025', detected);
      assert.strictEqual(fixedSep, '07-09-2025');

      const fixedSlash = harmonizeDateValue('11/04/2026', detected);
      assert.strictEqual(fixedSlash, '11-04-2026');

      const fixedAmbiguous = harmonizeDateValue('08-12-2025', detected);
      assert.strictEqual(fixedAmbiguous, '08-12-2025');

      const fixedExcel = harmonizeDateValue('45872', detected);
      assert.strictEqual(fixedExcel, '03-08-2025');

      // 3. Resolves ambiguous dates without warnings when columnDateFormat is passed
      const disambiguated = transformDate('11/04/2026', { columnDateFormat: detected });
      assert.strictEqual(disambiguated.value, '2026-04-11');
      assert.strictEqual(disambiguated.error, null);
      assert.strictEqual(disambiguated.warning, null, 'Warning eliminated by passed date format context');
    });

    it('rejects invalid calendar dates without silently modifying them', () => {
      const feb31 = transformDate('2026-02-31');
      assert.ok(feb31.error !== null, 'February 31 must be rejected');
      assert.ok(feb31.error.includes('does not have day 31'));

      const invalidDate = transformDate('not-a-date');
      assert.ok(invalidDate.error !== null);
    });
  });

  // 3. Numeric Conversions & Precision
  describe('3. Numeric Transformations', () => {
    it('converts numeric strings into integers and removes currency/separators', () => {
      const int1 = transformInteger('$2,500');
      assert.strictEqual(int1.value, 2500);
      assert.strictEqual(int1.error, null);

      const int2 = transformInteger('  150  ');
      assert.strictEqual(int2.value, 150);

      const invalidInt = transformInteger('invalid_int');
      assert.ok(invalidInt.error !== null);
    });

    it('converts strings into decimals with configured precision', () => {
      const dec1 = transformDecimal('$1,250.75');
      assert.strictEqual(dec1.value, 1250.75);

      const dec2 = transformDecimal('€4,500.5', { precision: 2 });
      assert.strictEqual(dec2.value, 4500.5);

      const invalidDec = transformDecimal('not_a_number');
      assert.ok(invalidDec.error !== null);
    });
  });

  // 4. Boolean Normalization
  describe('4. Boolean Normalization', () => {
    it('normalizes YES, NO, 1, 0, TRUE, FALSE, Y, N', () => {
      assert.strictEqual(transformBoolean('YES').value, true);
      assert.strictEqual(transformBoolean('1').value, true);
      assert.strictEqual(transformBoolean('TRUE').value, true);
      assert.strictEqual(transformBoolean('Y').value, true);

      assert.strictEqual(transformBoolean('NO').value, false);
      assert.strictEqual(transformBoolean('0').value, false);
      assert.strictEqual(transformBoolean('FALSE').value, false);
      assert.strictEqual(transformBoolean('N').value, false);
    });

    it('rejects unsupported boolean values with error', () => {
      const invalid = transformBoolean('maybe');
      assert.ok(invalid.error !== null);
      assert.ok(invalid.error.includes('Invalid boolean value'));
    });
  });

  // 5. Phone Normalization (International)
  describe('5. Phone Normalization', () => {
    it('removes spaces and formatting artifacts while preserving international country codes', () => {
      // US Phone
      const us = transformPhone(' (555) 234-5678 ', { defaultCountryCode: '+1' });
      assert.strictEqual(us.value, '+15552345678');
      assert.strictEqual(us.error, null);

      // UK Phone (must NOT be forced to India or US)
      const uk = transformPhone('+44 20 7946 0958');
      assert.strictEqual(uk.value, '+442079460958');
      assert.strictEqual(uk.error, null);

      // India Phone
      const inPhone = transformPhone('+91 98765 43210');
      assert.strictEqual(inPhone.value, '+919876543210');
      assert.strictEqual(inPhone.error, null);
    });

    it('rejects phone numbers with invalid digit counts', () => {
      const shortPhone = transformPhone('123');
      assert.ok(shortPhone.error !== null);
      assert.ok(shortPhone.error.includes('between 7 and 15 digits'));
    });
  });

  // 6. Pipeline Execution & Raw Preservation on Test CSV
  describe('6. Complete Pipeline Execution on clientsync_crm_schema_mapping_test.csv', () => {
    it('executes pipeline, reports diffs and errors, and preserves raw source values', () => {
      const csvPath = path.resolve(process.cwd(), 'clientsync_crm_schema_mapping_test.csv');
      const csvContent = fs.readFileSync(csvPath, 'utf8');
      const parsed = parseCSV(csvContent);

      assert.strictEqual(parsed.rows.length, 6);

      const mappings = [
        { sourceColumn: 'cust_name', destinationField: 'firstname' },
        { sourceColumn: 'cust_email', destinationField: 'email' },
        { sourceColumn: 'mobile_no', destinationField: 'phone' },
        { sourceColumn: 'joining_date', destinationField: 'createdate' },
        { sourceColumn: 'annual_rev', destinationField: 'revenue' },
        { sourceColumn: 'employee_count', destinationField: 'employees' },
        { sourceColumn: 'is_active', destinationField: 'is_active' },
        { sourceColumn: 'company', destinationField: 'company' },
      ];

      const fieldRules = {
        firstname: [{ type: TRANSFORMATION_TYPES.TRIM, enabled: true }, { type: TRANSFORMATION_TYPES.TITLECASE, enabled: true }],
        phone: [{ type: TRANSFORMATION_TYPES.PHONE_NORMALIZE, enabled: true, defaultCountryCode: '+1' }],
        createdate: [{ type: TRANSFORMATION_TYPES.DATE_FORMAT, inputFormat: 'auto', enabled: true }],
        revenue: [{ type: TRANSFORMATION_TYPES.TO_DECIMAL, precision: 2, enabled: true }],
        employees: [{ type: TRANSFORMATION_TYPES.TO_INTEGER, enabled: true }],
        is_active: [{ type: TRANSFORMATION_TYPES.TO_BOOLEAN, enabled: true }],
        company: [{ type: TRANSFORMATION_TYPES.TRIM, enabled: true }, { type: TRANSFORMATION_TYPES.EMPTY_TO_NULL, enabled: true }],
      };

      const result = executeTransformationPipeline({
        rows: parsed.rows,
        mappings,
        fieldRules,
      });

      // Verify stats
      assert.strictEqual(result.stats.totalRows, 6);
      assert.ok(result.stats.changedRowsCount >= 4, 'Multiple rows should have transformed values');
      assert.ok(result.stats.errorCount >= 3, 'Invalid record should trigger errors for bad date, bad int, bad boolean, bad phone');
      assert.ok(result.stats.warningCount >= 1, 'Ambiguous date (05/06/2026) must trigger warning');

      // Verify Row 1: "  Jeel Kathiria  " -> "Jeel Kathiria"
      const row1 = result.transformedRows[0];
      assert.strictEqual(row1.firstname, 'Jeel Kathiria');
      assert.strictEqual(row1.cust_name, '  Jeel Kathiria  '); // RAW source column preserved!
      assert.strictEqual(row1.phone, '+15552345678');
      assert.strictEqual(row1.createdate, '2026-11-25');
      assert.strictEqual(row1.revenue, 1250.75);
      assert.strictEqual(row1.employees, 150);
      assert.strictEqual(row1.is_active, true);
      assert.strictEqual(row1.company, 'Acme Corp');

      // Verify Row 2: UK Phone preserved + revenue cleaned
      const row2 = result.transformedRows[1];
      assert.strictEqual(row2.phone, '+442079460958');
      assert.strictEqual(row2.revenue, 4500.5);
      assert.strictEqual(row2.is_active, false);

      // Verify Row 5 (Error Record): Errors collected with details
      const errorRowErrors = result.errors.filter(e => e.rowNumber === 5);
      assert.ok(errorRowErrors.length >= 3);
      assert.ok(errorRowErrors.some(e => e.destinationField === 'createdate' && e.message.includes('2026-02-31')));
      assert.ok(errorRowErrors.some(e => e.destinationField === 'is_active' && e.message.includes('maybe')));
      assert.ok(errorRowErrors.some(e => e.destinationField === 'phone' && e.message.includes('123')));

      // Verify Empty string converted to null on row 6
      const row6 = result.transformedRows[5];
      assert.strictEqual(row6.company, null);
    });
  });
});
