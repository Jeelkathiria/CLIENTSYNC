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

async function runAuthTests() {
  console.log('\n--- [TEST SUITE] ClientSync Authentication & Workspace API ---');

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
    const testEmail = `alex.turner.${Date.now()}@clientsync.io`;
    const testPassword = 'SecurePassword123!';
    let authToken = null;
    let createdWorkspaceId = null;

    // 1. Validation error test (invalid email and short password)
    const invalidReg = await makeRequest('/api/auth/register', {
      method: 'POST',
      body: { name: 'A', email: 'not-an-email', password: '123' },
    });
    assert(invalidReg.status === 400, 'POST /api/auth/register rejects invalid input with 400');
    assert(invalidReg.data.success === false, 'Error response includes success=false');
    assert(Array.isArray(invalidReg.data.errors) && invalidReg.data.errors.length > 0, 'Returns specific validation field errors');

    // 2. Successful Registration
    const regRes = await makeRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Alex Turner',
        email: testEmail,
        password: testPassword,
        workspaceName: 'Acme Cloud Data',
      },
    });
    assert(regRes.status === 201, 'POST /api/auth/register returns 201 Created');
    assert(regRes.data.success === true, 'Registration reports success: true');
    assert(regRes.data.data.token !== undefined, 'Returns signed JWT token');
    assert(regRes.data.data.user.email === testEmail.toLowerCase(), 'Returns matching sanitized user email');
    assert(regRes.data.data.user.passwordHash === undefined, 'Never exposes passwordHash in response');
    assert(regRes.data.data.workspace !== undefined, 'Automatically provisions initial workspace');
    assert(regRes.data.data.workspace.name === 'Acme Cloud Data', 'Workspace name matches registration input');

    authToken = regRes.data.data.token;
    createdWorkspaceId = regRes.data.data.workspace.id;

    // 3. Duplicate Registration Prevention
    const dupRes = await makeRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Alex Turner',
        email: testEmail,
        password: testPassword,
      },
    });
    assert(dupRes.status === 409, 'POST /api/auth/register rejects duplicate email with 409 Conflict');

    // 4. Successful Login
    const loginRes = await makeRequest('/api/auth/login', {
      method: 'POST',
      body: {
        email: testEmail,
        password: testPassword,
      },
    });
    assert(loginRes.status === 200, 'POST /api/auth/login returns 200 OK');
    assert(loginRes.data.success === true, 'Login reports success: true');
    assert(loginRes.data.data.token !== undefined, 'Login returns new valid JWT token');
    assert(loginRes.data.data.user.passwordHash === undefined, 'Login never exposes passwordHash');

    // 5. Failed Login with Invalid Password
    const badLoginRes = await makeRequest('/api/auth/login', {
      method: 'POST',
      body: {
        email: testEmail,
        password: 'IncorrectPassword999!',
      },
    });
    assert(badLoginRes.status === 401, 'POST /api/auth/login rejects wrong password with 401 Unauthorized');

    // 6. Protected Route Without Token
    const unauthMe = await makeRequest('/api/auth/me');
    assert(unauthMe.status === 401, 'GET /api/auth/me rejects unauthenticated request with 401');

    // 7. Protected Route With Token
    const authMe = await makeRequest('/api/auth/me', {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert(authMe.status === 200, 'GET /api/auth/me returns 200 OK with valid token');
    assert(authMe.data.data.user.email === testEmail.toLowerCase(), 'Profile matches authenticated user');

    // 8. Workspace Management (List Workspaces)
    const listWs = await makeRequest('/api/workspaces', {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert(listWs.status === 200, 'GET /api/workspaces returns 200 OK');
    assert(Array.isArray(listWs.data.data.workspaces), 'Returns workspaces array');
    assert(listWs.data.data.workspaces.length >= 1, 'Includes auto-provisioned workspace');

    // 9. Create Second Workspace
    const createWs = await makeRequest('/api/workspaces', {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
      body: { name: 'Fintech Migration Workspace' },
    });
    assert(createWs.status === 201, 'POST /api/workspaces creates second workspace with 201');
    assert(createWs.data.data.name === 'Fintech Migration Workspace', 'New workspace name matches input');

    console.log(`\nAuth Test Summary: ${passed} passed, ${failed} failed.\n`);
  } finally {
    server.close();
  }

  if (failed > 0) {
    process.exit(1);
  }
}

runAuthTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
