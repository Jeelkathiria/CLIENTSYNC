import assert from 'node:assert';
import http from 'node:http';
import app from '../src/app.js';
import { TRANSFORMATION_TYPES } from '../src/services/transformationEngine.js';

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
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function runTransformationTests() {
  console.log('\n--- [TEST SUITE] ClientSync Backend Transformation API ---');

  server = app.listen(0);
  const port = server.address().port;
  baseUrl = `http://localhost:${port}`;

  try {
    // 1. Test POST /api/transformations/preview
    const sampleRows = [
      { cust_name: '   Jeel Kathiria   ', mobile_no: ' (555) 234-5678 ', joining_date: '25-11-2026', annual_rev: '$1,250.75', is_active: 'YES' },
      { cust_name: 'ALEX RIVERA', mobile_no: '+44 20 7946 0958', joining_date: '2026/11/25', annual_rev: '€4,500.50', is_active: '0' },
      { cust_name: 'Invalid Row', mobile_no: '123', joining_date: '2026-02-31', annual_rev: 'not_a_num', is_active: 'maybe' },
      { cust_name: 'Month Name & Numeric Row', mobile_no: '9876543210', joining_date: '03-Aug-2026', annual_rev: '500', is_active: '1' },
      { cust_name: 'Excel Date Row', mobile_no: '9876543210', joining_date: '45872', annual_rev: '500', is_active: '1' },
    ];

    const mappings = [
      { sourceColumn: 'cust_name', destinationField: 'firstname' },
      { sourceColumn: 'mobile_no', destinationField: 'phone' },
      { sourceColumn: 'joining_date', destinationField: 'createdate' },
      { sourceColumn: 'annual_rev', destinationField: 'revenue' },
      { sourceColumn: 'is_active', destinationField: 'is_active' },
    ];

    const fieldRules = {
      firstname: [{ type: TRANSFORMATION_TYPES.TRIM, enabled: true }, { type: TRANSFORMATION_TYPES.TITLECASE, enabled: true }],
      phone: [{ type: TRANSFORMATION_TYPES.PHONE_NORMALIZE, enabled: true, defaultCountryCode: '+1' }],
      createdate: [{ type: TRANSFORMATION_TYPES.DATE_FORMAT, enabled: true, inputFormat: 'auto' }],
      revenue: [{ type: TRANSFORMATION_TYPES.TO_DECIMAL, precision: 2, enabled: true }],
      is_active: [{ type: TRANSFORMATION_TYPES.TO_BOOLEAN, enabled: true }],
    };

    const previewRes = await request('POST', '/api/transformations/preview', {
      rows: sampleRows,
      mappings,
      fieldRules,
    });

    assert.strictEqual(previewRes.status, 200, 'POST /api/transformations/preview returns 200');
    assert.strictEqual(previewRes.body.success, true);
    const data = previewRes.body.data;

    assert.strictEqual(data.transformedRows.length, 5);
    assert.strictEqual(data.transformedRows[0].firstname, 'Jeel Kathiria');
    assert.strictEqual(data.transformedRows[0].phone, '+15552345678');
    assert.strictEqual(data.transformedRows[0].createdate, '2026-11-25');
    assert.strictEqual(data.transformedRows[0].revenue, 1250.75);
    assert.strictEqual(data.transformedRows[0].is_active, true);
    // UK phone preserved
    assert.strictEqual(data.transformedRows[1].phone, '+442079460958');

    // Month name transformed automatically to numeric ISO (03-Aug-2026 -> 2026-08-03)
    assert.strictEqual(data.transformedRows[3].createdate, '2026-08-03');

    // Excel serial date transformed automatically to numeric ISO (45872 -> 2025-08-03)
    assert.strictEqual(data.transformedRows[4].createdate, '2025-08-03');

    // Errors collected for row 3
    assert.ok(data.errors.length >= 3);
    console.log('  ✓ PASS: POST /api/transformations/preview executes pipeline, cleans strings/dates/nums/bools, and captures errors');

    // 2. Test POST /api/transformations/save
    const saveRes = await request('POST', '/api/transformations/save', {
      importId: 'test-imp-3b',
      workspaceId: 'ws-default',
      rulesApplied: fieldRules,
      errorsSummary: data.errors,
      stats: data.stats,
    });

    assert.strictEqual(saveRes.status, 201, 'POST /api/transformations/save returns 201');
    assert.strictEqual(saveRes.body.data.importId, 'test-imp-3b');
    console.log('  ✓ PASS: POST /api/transformations/save persists transformation execution job');

    // 3. Test GET /api/transformations/:importId
    const getRes = await request('GET', '/api/transformations/test-imp-3b');
    assert.strictEqual(getRes.status, 200, 'GET /api/transformations/:importId returns 200');
    assert.strictEqual(getRes.body.data.importId, 'test-imp-3b');
    assert.strictEqual(getRes.body.data.status, 'COMPLETED');
    console.log('  ✓ PASS: GET /api/transformations/:importId retrieves saved transformation metadata');

    console.log('\nTransformation Backend API Test Summary: All tests passed successfully!\n');
  } finally {
    server.close();
  }
}

runTransformationTests().catch((err) => {
  console.error('❌ Transformation tests failed:', err);
  if (server) server.close();
  process.exit(1);
});
