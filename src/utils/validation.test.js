import { parseCSV } from './csvParser.js';
import { validateDataset, validateRow, parseAndValidateDate } from './validationRules.js';

console.log('--- Testing CSV Parsing, Validation, and Inline Editing ---');

// Test dataset with an invalid email, a missing customer ID, and multi-format dates
const sampleCSV = `Customer ID,Full Name,Email,Company,Phone,Joining Date
CS-101,Alice Smith,alice@example.com,Acme Corp,+1 (555) 123-4567,25-11-2026
,Bob Jones,bob@invalid,Beta LLC,123,25/11/2026
CS-103,Charlie Brown,charlie@test.com,Gamma Inc,+1 (555) 987-6543,2026-11-25`;

const parsed = parseCSV(sampleCSV);
console.log('Total Rows:', parsed.stats.totalRows);
console.log('Blocking Errors Count:', parsed.stats.errorCount);
console.log('Warnings Count:', parsed.stats.warningCount);
console.log('Import Status:', parsed.importStatus);
console.log('Is Ready for Migration:', parsed.stats.isReady);

// Notice: 25-11-2026, 25/11/2026, and 2026-11-25 are all recognized as valid dates!
// So errors should ONLY be 2 (missing ID on row 2 and invalid email on row 2), NOT date errors.
if (parsed.stats.errorCount !== 2) {
  console.error(`FAIL: Expected 2 blocking errors (missing ID on row 2 and invalid email on row 2), got ${parsed.stats.errorCount}`);
  process.exit(1);
}

// Test Date Parsing with all writing orders
console.log('\n--- Testing Date Parsing with Multi-Format Support ---');
const d1 = parseAndValidateDate('25-11-2026');
const d2 = parseAndValidateDate('25/11/2026');
const d3 = parseAndValidateDate('2026-11-25');
const d4 = parseAndValidateDate('11/25/2026');
const dAug = parseAndValidateDate('03-Aug-2026');
const dFeb = parseAndValidateDate('17-Feb-2026');
const dSep = parseAndValidateDate('07-Sep-2025');
const dExcel = parseAndValidateDate('45872');
const dCompact = parseAndValidateDate('20260803');
const dLeap = parseAndValidateDate('29-02-2024');
const dNonLeap = parseAndValidateDate('29-02-2025');
const dInvalidDay = parseAndValidateDate('31-04-2026');

if (!d1.isValid || d1.normalized !== '2026-11-25') {
  console.error('FAIL: Expected 25-11-2026 to parse to 2026-11-25', d1);
  process.exit(1);
}
if (!d2.isValid || d2.normalized !== '2026-11-25') {
  console.error('FAIL: Expected 25/11/2026 to parse to 2026-11-25', d2);
  process.exit(1);
}
if (!d3.isValid || d3.normalized !== '2026-11-25') {
  console.error('FAIL: Expected 2026-11-25 to parse to 2026-11-25', d3);
  process.exit(1);
}
if (!d4.isValid || d4.normalized !== '2026-11-25') {
  console.error('FAIL: Expected 11/25/2026 to parse to 2026-11-25', d4);
  process.exit(1);
}
if (!dAug.isValid || dAug.normalized !== '2026-08-03') {
  console.error('FAIL: Expected 03-Aug-2026 to parse to 2026-08-03', dAug);
  process.exit(1);
}
if (!dFeb.isValid || dFeb.normalized !== '2026-02-17') {
  console.error('FAIL: Expected 17-Feb-2026 to parse to 2026-02-17', dFeb);
  process.exit(1);
}
if (!dSep.isValid || dSep.normalized !== '2025-09-07') {
  console.error('FAIL: Expected 07-Sep-2025 to parse to 2025-09-07', dSep);
  process.exit(1);
}
if (!dExcel.isValid || dExcel.normalized !== '2025-08-03') {
  console.error('FAIL: Expected Excel 45872 to parse to 2025-08-03', dExcel);
  process.exit(1);
}
if (!dCompact.isValid || dCompact.normalized !== '2026-08-03') {
  console.error('FAIL: Expected 20260803 to parse to 2026-08-03', dCompact);
  process.exit(1);
}
if (!dLeap.isValid || dLeap.normalized !== '2024-02-29') {
  console.error('FAIL: Expected leap year 29-02-2024 to be valid', dLeap);
  process.exit(1);
}
if (dNonLeap.isValid) {
  console.error('FAIL: Expected non-leap year 29-02-2025 to be invalid', dNonLeap);
  process.exit(1);
}
if (dInvalidDay.isValid) {
  console.error('FAIL: Expected 31-04-2026 (April has 30 days) to be invalid', dInvalidDay);
  process.exit(1);
}
console.log('✓ All Date Writing Orders and Calendar Limits Verified Successfully!');

// Now simulate user inline editing on row 2:
// Step 1: User fixes Customer ID on row 2 to 'CS-102'
let row2 = parsed.rows[1];
row2['Customer ID'] = 'CS-102';
let reval1 = validateRow(row2, parsed.headers, parsed.columnMeta);
console.log('\nAfter fixing Customer ID on row 2:');
console.log('Row 2 errors:', reval1.errorCount);
console.log('Row 2 status:', reval1.status);

if (reval1.errorCount !== 1) {
  console.error('FAIL: Expected 1 remaining error (invalid email)');
  process.exit(1);
}

// Step 2: User fixes Email on row 2 to 'bob@beta.com'
row2['Email'] = 'bob@beta.com';
let reval2 = validateRow(row2, parsed.headers, parsed.columnMeta);
console.log('\nAfter fixing Email on row 2:');
console.log('Row 2 errors:', reval2.errorCount);
console.log('Row 2 status:', reval2.status);

// Step 3: Run full dataset revalidation
parsed.rows[1] = { ...row2, ...reval2 };
const fullReval = validateDataset(parsed.headers, parsed.rows, parsed.columnMeta);
console.log('\nFull dataset after resolving all errors:');
console.log('Total Errors:', fullReval.stats.errorCount);
console.log('Import Status:', fullReval.importStatus);
console.log('Is Ready:', fullReval.stats.isReady);

if (fullReval.stats.errorCount === 0 && fullReval.stats.isReady === true && fullReval.importStatus === 'Ready for Review') {
  console.log('\n✓ ALL TESTS PASSED: Validation rules, inline correction, multi-format dates, and readiness transition verified!');
} else {
  console.error('FAIL: Dataset did not transition to Ready when all errors were resolved.');
  process.exit(1);
}
