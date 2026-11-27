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

async function runImportTests() {
  console.log('\n--- [TEST SUITE] ClientSync Duplicate Detection & Import APIs ---');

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
    const workspaceId = 'ws-test-dup-1';
    const testHash = 'a1b2c3d4e5f60718293a4b5c6d7e8f901234567890abcdef1234567890abcdef';
    const testFileName = 'customer_records_2026.csv';

    // 1. Initial check - file should not be duplicate
    const initialCheck = await makeRequest('/api/imports/check-duplicate', {
      method: 'POST',
      body: { workspaceId, fileName: testFileName, fileHash: testHash },
    });
    assert(initialCheck.status === 200, 'POST /api/imports/check-duplicate returns 200');
    assert(initialCheck.data.data.isDuplicate === false, 'Fresh file is flagged isDuplicate=false');

    // 2. Register/Save import
    const saveRes = await makeRequest('/api/imports', {
      method: 'POST',
      body: {
        id: 'imp-dup-test-01',
        workspaceId,
        fileName: testFileName,
        fileHash: testHash,
        fileSize: 45000,
        totalRows: 120,
        totalColumns: 6,
        status: 'READY',
      },
    });
    assert(saveRes.status === 201, 'POST /api/imports registers import with 201');
    assert(saveRes.data.data.fileHash === testHash, 'Persists fileHash correctly');

    // 2b. Attempt to save the exact same import again -> should be blocked with 409 Conflict
    const dupSaveRes = await makeRequest('/api/imports', {
      method: 'POST',
      body: {
        id: 'imp-dup-test-02',
        workspaceId,
        fileName: testFileName,
        fileHash: testHash,
        fileSize: 45000,
        totalRows: 120,
        totalColumns: 6,
        status: 'READY',
      },
    });
    assert(dupSaveRes.status === 409, 'POST /api/imports strictly blocks duplicate upload with 409 Conflict');
    assert(dupSaveRes.data.success === false, 'Duplicate response indicates failure');
    assert(dupSaveRes.data.message.includes('Upload blocked'), 'Contains upload blocked error message');

    // 3. Exact Duplicate Check (same fileHash, same or different filename)
    const exactDupCheck = await makeRequest('/api/imports/check-duplicate', {
      method: 'POST',
      body: { workspaceId, fileName: 'renamed_copy.csv', fileHash: testHash },
    });
    assert(exactDupCheck.data.data.isDuplicate === true, 'Detects identical content hash even with different filename');
    assert(exactDupCheck.data.data.conflictType === 'exact_duplicate', 'Correctly flags conflictType as exact_duplicate');
    assert(exactDupCheck.data.data.existingImport.fileName === testFileName, 'Returns original uploaded filename');

    // 4. Filename Conflict Check (same filename, different fileHash)
    const nameConflictCheck = await makeRequest('/api/imports/check-duplicate', {
      method: 'POST',
      body: { workspaceId, fileName: testFileName, fileHash: 'different_hash_99999' },
    });
    assert(nameConflictCheck.data.data.isDuplicate === true, 'Detects filename conflict when name matches but hash differs');
    assert(nameConflictCheck.data.data.conflictType === 'filename_conflict', 'Flags conflictType as filename_conflict');

    // 5. GET /api/imports - should contain the registered import
    const getRes = await makeRequest(`/api/imports?workspaceId=${workspaceId}`);
    assert(getRes.status === 200, 'GET /api/imports returns 200');
    assert(getRes.data.data.some(i => i.id === 'imp-dup-test-01'), 'Import list contains imp-dup-test-01');

    // 6. DELETE /api/imports/:id - Delete the import from database
    const deleteRes = await makeRequest(`/api/imports/imp-dup-test-01?workspaceId=${workspaceId}`, {
      method: 'DELETE',
    });
    assert(deleteRes.status === 200, 'DELETE /api/imports/:id returns 200 OK');
    assert(deleteRes.data.success === true, 'Delete response indicates success');
    assert(deleteRes.data.message.includes('deleted'), 'Delete response message confirms deletion');

    // 7. Verify import is gone from GET /api/imports
    const getAfterDeleteRes = await makeRequest(`/api/imports?workspaceId=${workspaceId}`);
    assert(!getAfterDeleteRes.data.data.some(i => i.id === 'imp-dup-test-01'), 'Import is no longer in GET /api/imports');

    // 8. Verify Duplicate Check is now CLEAN (isDuplicate=false) for the deleted file
    const dupCheckAfterDelete = await makeRequest('/api/imports/check-duplicate', {
      method: 'POST',
      body: { workspaceId, fileName: testFileName, fileHash: testHash },
    });
    assert(dupCheckAfterDelete.status === 200, 'Duplicate check after deletion returns 200');
    assert(dupCheckAfterDelete.data.data.isDuplicate === false, 'Deleted file is no longer reported as duplicate in DB');

    // 9. Verify re-uploading the same file now SUCCEEDS with 201 (not blocked with 409)
    const reSaveRes = await makeRequest('/api/imports', {
      method: 'POST',
      body: {
        id: 'imp-dup-test-01-reuploaded',
        workspaceId,
        fileName: testFileName,
        fileHash: testHash,
        fileSize: 45000,
        totalRows: 120,
        totalColumns: 6,
        status: 'READY',
      },
    });
    assert(reSaveRes.status === 201, 'Re-saving deleted file succeeds with 201 Created (no 409 block)');
    assert((reSaveRes.data.data.originalFileName || reSaveRes.data.data.fileName) === testFileName, 'Re-uploaded import registered successfully');

    // 10. Clean up test by deleting by filename
    const deleteByNameRes = await makeRequest(`/api/imports/${testFileName}?workspaceId=${workspaceId}`, {
      method: 'DELETE',
    });
    assert(deleteByNameRes.status === 200, 'DELETE by filename succeeds with 200');

    console.log(`\nImport Test Summary: ${passed} passed, ${failed} failed.\n`);
  } finally {
    server.close();
  }

  if (failed > 0) {
    process.exit(1);
  }
}

runImportTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
