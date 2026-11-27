import assert from 'node:assert';
import http from 'node:http';
import app from '../src/app.js';

let server;
let baseUrl;

function request(method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const options = {
      method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const json = data ? JSON.parse(data) : {};
          resolve({ status: res.statusCode, headers: res.headers, body: json });
        } catch (e) {
          resolve({ status: res.statusCode, headers: res.headers, body: data });
        }
      });
    });

    req.on('error', reject);
    if (body) {
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

async function runValidationAndExportTests() {
  console.log('\n--- [TEST SUITE] ClientSync Backend Validation & Export APIs (Phase 3C) ---');

  server = app.listen(0);
  const port = server.address().port;
  baseUrl = `http://localhost:${port}`;

  let passed = 0;
  let failed = 0;

  function testAssert(condition, message) {
    if (condition) {
      console.log(`  ✓ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${message}`);
      failed++;
    }
  }

  try {
    const testWorkspaceId = 'ws-test-val-01';
    const testImportId = 'imp-test-val-01';

    const testSchema = {
      id: 'schema-test-sf',
      name: 'Salesforce Contact Schema',
      fields: [
        { name: 'FirstName', label: 'First Name', dataType: 'String', isRequired: false },
        { name: 'LastName', label: 'Last Name', dataType: 'String', isRequired: true },
        { name: 'Email', label: 'Email', dataType: 'Email', isRequired: true, isUnique: true },
        { name: 'Phone', label: 'Phone', dataType: 'Phone', isRequired: false },
        { name: 'CreatedDate', label: 'Created Date', dataType: 'Date', isRequired: false },
        { name: 'AnnualRevenue', label: 'Annual Revenue', dataType: 'Decimal', isRequired: false },
      ],
    };

    const testRecords = [
      { _rowId: 1, id: 'REC-1', FirstName: 'Jeel', LastName: 'Kathiria', Email: 'jeel@gmail.com', Phone: '+1 555 234 5678', CreatedDate: '2026-11-25', AnnualRevenue: '1250.75' },
      { _rowId: 2, id: 'REC-2', FirstName: 'Alex', LastName: 'Rivera', Email: 'alex@corp.com', Phone: '+44 20 7946 0958', CreatedDate: '2026-11-25', AnnualRevenue: '4500.50' },
      // Duplicate phone warning
      { _rowId: 3, id: 'REC-3', FirstName: 'Maria', LastName: 'Garcia', Email: 'maria@domain.com', Phone: '+44 20 7946 0958', CreatedDate: '2026-11-25', AnnualRevenue: '12000' },
      // Blocking error: bad email, invalid date, missing required LastName
      { _rowId: 4, id: 'REC-4', FirstName: 'Error User', LastName: '', Email: 'bad_email', Phone: '123', CreatedDate: '2026-02-31', AnnualRevenue: 'invalid_num' },
    ];

    const activeMappings = [
      { sourceColumn: 'first_name', destinationField: 'FirstName' },
      { sourceColumn: 'last_name', destinationField: 'LastName' },
      { sourceColumn: 'email', destinationField: 'Email' },
      { sourceColumn: 'phone', destinationField: 'Phone' },
      { sourceColumn: 'created_date', destinationField: 'CreatedDate' },
      { sourceColumn: 'annual_revenue', destinationField: 'AnnualRevenue' },
    ];

    // 1. Test POST /api/validation/:importId/run
    const runRes = await request('POST', `/api/validation/${testImportId}/run`, {
      workspaceId: testWorkspaceId,
      destinationSchema: testSchema,
      activeMappings,
      records: testRecords,
    });

    testAssert(runRes.status === 200, 'POST /api/validation/:importId/run returns 200 OK');
    testAssert(runRes.body.data.summary.totalRecords === 4, 'Validates all 4 records');
    testAssert(runRes.body.data.summary.readyCount === 1, 'Accurately computes 1 READY record');
    testAssert(runRes.body.data.summary.warningCount === 2, 'Accurately computes 2 WARNING records (rows 2 and 3 duplicate phone)');
    testAssert(runRes.body.data.summary.blockedCount === 1, 'Accurately computes 1 BLOCKED record (row 4)');
    testAssert(runRes.body.data.isMigrationReady === false, 'Flags dataset as not migration-ready due to blocked records');

    // 2. Test GET /api/validation/:importId
    const getRes = await request('GET', `/api/validation/${testImportId}?workspaceId=${testWorkspaceId}`);
    testAssert(getRes.status === 200, 'GET /api/validation/:importId returns 200 with saved run');
    testAssert(getRes.body.data.importId === testImportId, 'Returns matching importId');

    // 3. Test GET /api/validation/:importId/records with status filter
    const blockedRecordsRes = await request('GET', `/api/validation/${testImportId}/records?workspaceId=${testWorkspaceId}&status=BLOCKED`);
    testAssert(blockedRecordsRes.status === 200, 'GET /api/validation/:importId/records returns 200');
    testAssert(blockedRecordsRes.body.data.total === 1, 'Filters strictly 1 BLOCKED record');
    testAssert(blockedRecordsRes.body.data.records[0]._validationStatus === 'BLOCKED', 'Record status is BLOCKED');

    // 4. Test GET /api/validation/:importId/records/:recordId
    const detailRes = await request('GET', `/api/validation/${testImportId}/records/REC-4?workspaceId=${testWorkspaceId}`);
    testAssert(detailRes.status === 200, 'GET /api/validation/:importId/records/:recordId returns record details');
    testAssert(detailRes.body.data._errorCount > 0, 'Returns active errors on blocked record');

    // 5. Test GET /api/validation/:importId/report (Download CSV Audit Report)
    const reportRes = await request('GET', `/api/validation/${testImportId}/report?workspaceId=${testWorkspaceId}`);
    testAssert(reportRes.status === 200, 'GET /api/validation/:importId/report returns 200 OK');
    testAssert(reportRes.headers['content-type'].includes('text/csv'), 'Report content-type is text/csv');
    testAssert(reportRes.body.includes('CLIENTSYNC CRM MIGRATION VALIDATION AUDIT REPORT'), 'Report contains header metadata');
    testAssert(reportRes.body.includes('INVALID_EMAIL'), 'Report details invalid email violation');

    // 6. Test GET /api/exports/:importId/preview
    const previewRes = await request('GET', `/api/exports/${testImportId}/preview?workspaceId=${testWorkspaceId}&exportType=READY_AND_WARNING`);
    testAssert(previewRes.status === 200, 'GET /api/exports/:importId/preview returns 200');
    testAssert(previewRes.body.data.exportableCount === 3, 'Preview includes 3 exportable records (2 ready + 1 warning)');
    testAssert(previewRes.body.data.excludedCount === 1, 'Preview excludes 1 blocked record');

    // 7. Test POST /api/exports/:importId (Generate Migration CSV)
    const exportRes = await request('POST', `/api/exports/${testImportId}`, {
      workspaceId: testWorkspaceId,
      destinationSchema: testSchema,
      records: runRes.body.data.sampleRecords.concat(testRecords.slice(runRes.body.data.sampleRecords.length)),
      exportType: 'READY_AND_WARNING',
      fileName: 'customer_migration_batch',
    });

    testAssert(exportRes.status === 201, 'POST /api/exports/:importId generates export with 201 Created');
    testAssert(exportRes.body.data.exportedCount === 3, 'Exports exactly 3 ready/warning records');
    testAssert(exportRes.body.data.excludedCount === 1, 'Excludes the 1 blocked record');
    const generatedExportId = exportRes.body.data.exportId;

    // 8. Test GET /api/exports/:exportId/download
    const downloadRes = await request('GET', `/api/exports/${generatedExportId}/download?workspaceId=${testWorkspaceId}`);
    testAssert(downloadRes.status === 200, 'GET /api/exports/:exportId/download returns 200 OK');
    testAssert(downloadRes.headers['content-type'].includes('text/csv'), 'Download header has text/csv');
    testAssert(downloadRes.headers['content-disposition'].includes('attachment;'), 'Header specifies attachment download');

    const csvLines = downloadRes.body.split('\r\n');
    testAssert(csvLines[0] === 'FirstName,LastName,Email,Phone,CreatedDate,AnnualRevenue', 'CSV header uses destination field names strictly');
    testAssert(!downloadRes.body.includes('bad_email'), 'Blocked bad_email is excluded from migration file');

    // Formula injection safeguard verification in exported CSV:
    // Phone starting with + is prefixed with '
    testAssert(downloadRes.body.includes("'+44 20 7946 0958"), 'Phone with leading + is safely escaped with leading single quote against formula injection');

    // 9. Workspace Isolation: Attempting cross-workspace access
    const crossWorkspaceRes = await request('GET', `/api/exports/${generatedExportId}/download?workspaceId=another-workspace-999`);
    testAssert(crossWorkspaceRes.status === 404, 'Enforces workspace isolation: cross-workspace export access returns 404');

    console.log(`\nBackend Validation Test Summary: ${passed} passed, ${failed} failed.\n`);
  } finally {
    server.close();
  }

  if (failed > 0) {
    process.exit(1);
  }
}

runValidationAndExportTests().catch((err) => {
  console.error('Fatal test error in validation suite:', err);
  process.exit(1);
});
