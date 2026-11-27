import http from 'http';
import app from '../src/app.js';

let server;
let baseUrl;

function makeRequest(path, { method = 'GET', headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const req = http.request(
      url,
      {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
      },
      (res) => {
        let rawData = '';
        res.on('data', (chunk) => (rawData += chunk));
        res.on('end', () => {
          try {
            const parsed = JSON.parse(rawData);
            resolve({ status: res.statusCode, data: parsed });
          } catch (e) {
            resolve({ status: res.statusCode, text: rawData });
          }
        });
      }
    );
    req.on('error', reject);
    if (body) {
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

async function runHealthTests() {
  console.log('\n--- [TEST SUITE] ClientSync Health & Foundation Endpoints ---');

  // Start server on an ephemeral random free port
  server = app.listen(0);
  const port = server.address().port;
  baseUrl = `http://127.0.0.1:${port}`;

  let passed = 0;
  let failed = 0;

  function assert(condition, testName) {
    if (condition) {
      console.log(`  ✓ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${testName}`);
      failed++;
    }
  }

  try {
    // 1. Test Root Welcome Endpoint
    const rootRes = await makeRequest('/');
    assert(rootRes.status === 200, 'GET / returns 200 OK');
    assert(rootRes.data.name === 'ClientSync API Server', 'GET / returns ClientSync metadata');

    // 2. Test GET /api Endpoint
    const apiRes = await makeRequest('/api');
    assert(apiRes.status === 200, 'GET /api returns 200 OK');
    assert(apiRes.data.success === true, 'GET /api adheres to standardized success format');

    // 3. Test GET /api/health Endpoint
    const healthRes = await makeRequest('/api/health');
    assert(healthRes.status === 200, 'GET /api/health returns 200 OK');
    assert(healthRes.data.success === true, 'GET /api/health success is true');
    assert(healthRes.data.data.services.api.status === 'online', 'API service reports online status');
    assert(healthRes.data.data.services.database !== undefined, 'Health reports PostgreSQL database status');
    assert(healthRes.data.data.services.redis !== undefined, 'Health reports Redis status');

    // 4. Test 404 Not Found Handler
    const notFoundRes = await makeRequest('/api/invalid-route-xyz');
    assert(notFoundRes.status === 404, 'Undefined route returns 404 Not Found');
    assert(notFoundRes.data.success === false, '404 adheres to standardized error format');

    console.log(`\nHealth Test Summary: ${passed} passed, ${failed} failed.\n`);
  } finally {
    server.close();
  }

  if (failed > 0) {
    process.exit(1);
  }
}

runHealthTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
