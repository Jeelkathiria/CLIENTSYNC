import assert from 'node:assert';
import http from 'node:http';
import app from '../src/app.js';
import {
  encryptToken,
  decryptToken,
  generateOAuthState,
  verifyOAuthState
} from '../src/utils/cryptoHelper.js';
import {
  saveConnection,
  findConnectionByWorkspaceId,
  updateConnectionTokens,
  deleteConnection,
  saveDiscoveredSalesforceSchema,
  findSalesforceSchemasByWorkspaceId
} from '../src/repositories/salesforceRepository.js';
import { listDestinationSchemas } from '../src/repositories/schemaRepository.js';
import { generateMappingSuggestions } from '../src/services/mappingEngine.js';
import { validateTransformedRecords } from '../src/services/destinationValidator.js';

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
        'Accept': 'application/json',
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

async function runSalesforceTests() {
  console.log('\n--- [TEST SUITE] ClientSync Phase 3D: Salesforce Dynamic Discovery & Integration ---');

  server = app.listen(0);
  const port = server.address().port;
  baseUrl = `http://localhost:${port}`;

  try {
    // -------------------------------------------------------------
    // SECTION 1: AES-256-GCM Token Encryption & State Cryptography
    // -------------------------------------------------------------
    console.log('\n1. Security & Cryptography:');

    const sampleToken = '00D5g00000KXYZ!AR8AQM_Real_Salesforce_Access_Token_Value_12345';
    const encrypted = encryptToken(sampleToken);
    assert.ok(encrypted, 'Encrypted token should not be empty');
    assert.notStrictEqual(encrypted, sampleToken, 'Encrypted token must not be plaintext');
    assert.strictEqual(encrypted.split(':').length, 3, 'Encrypted format must be iv:tag:ciphertext');

    const decrypted = decryptToken(encrypted);
    assert.strictEqual(decrypted, sampleToken, 'Decrypted token must match original token');
    console.log('  ✓ PASS: AES-256-GCM token encryption & decryption verified');

    // Tampered ciphertext or tag must fail
    const parts = encrypted.split(':');
    const tamperedTag = parts[0] + ':' + 'ffffffffffffffffffffffffffffffff' + ':' + parts[2];
    assert.throws(() => {
      decryptToken(tamperedTag);
    }, /Unsupported state|auth failed|bad decrypt/i, 'Tampered auth tag must throw');
    console.log('  ✓ PASS: Cryptographic authentication tag rejects tampered tokens');

    // State HMAC Generation & Verification
    const statePayload = { workspaceId: 'ws-test-123', environment: 'production' };
    const signedState = generateOAuthState(statePayload);
    assert.ok(signedState, 'Signed state must be generated');

    const verifiedState = verifyOAuthState(signedState);
    assert.strictEqual(verifiedState.workspaceId, 'ws-test-123');
    assert.strictEqual(verifiedState.environment, 'production');

    // Tampered state must be rejected
    const tamperedState = signedState + 'bad';
    assert.throws(() => {
      verifyOAuthState(tamperedState);
    }, /potential CSRF detected|Invalid OAuth state signature/i);
    console.log('  ✓ PASS: Cryptographically secure OAuth state generation and HMAC validation');

    // -------------------------------------------------------------
    // SECTION 2: Workspace Isolation & Token Storage
    // -------------------------------------------------------------
    console.log('\n2. Workspace Isolation & Storage:');

    const wsA = 'ws-corp-alpha';
    const wsB = 'ws-corp-beta';

    await saveConnection({
      workspaceId: wsA,
      organizationId: '00D5g000000ABCD',
      organizationName: 'Alpha Corp Salesforce Org',
      instanceUrl: 'https://alpha-corp.my.salesforce.com',
      loginUrl: 'https://login.salesforce.com',
      accessToken: 'alpha-access-token-999',
      refreshToken: 'alpha-refresh-token-888',
      environment: 'production',
      status: 'CONNECTED',
    });

    const connA = await findConnectionByWorkspaceId(wsA);
    assert.ok(connA, 'Connection for Workspace A should exist');
    assert.strictEqual(connA.organizationId, '00D5g000000ABCD');
    assert.strictEqual(decryptToken(connA.encryptedAccessToken), 'alpha-access-token-999');

    // Workspace B cannot access Workspace A's connection
    const connB = await findConnectionByWorkspaceId(wsB);
    assert.strictEqual(connB, null, 'Workspace B must not access Workspace A connection');
    console.log('  ✓ PASS: Strict multi-tenant workspace isolation for CRM credentials');

    // Token refresh update
    await updateConnectionTokens(wsA, {
      accessToken: 'refreshed-alpha-token-777',
      refreshToken: 'alpha-refresh-token-888',
    });
    const connAUpdated = await findConnectionByWorkspaceId(wsA);
    assert.strictEqual(decryptToken(connAUpdated.encryptedAccessToken), 'refreshed-alpha-token-777');
    console.log('  ✓ PASS: Token rotation & refresh successfully updates encrypted credentials');

    // -------------------------------------------------------------
    // SECTION 3: HTTP API Endpoints & Authorization Flow
    // -------------------------------------------------------------
    console.log('\n3. Salesforce HTTP API Endpoints:');

    // Connect endpoint
    const connectRes = await request('GET', '/api/integrations/salesforce/connect?environment=production', null, {
      'x-workspace-id': wsA,
    });
    assert.strictEqual(connectRes.status, 200);
    assert.strictEqual(connectRes.body.success, true);
    assert.ok(connectRes.body.data.authUrl.includes('login.salesforce.com'), 'Auth URL targets production');
    assert.ok(connectRes.body.data.authUrl.includes('response_type=code'), 'Auth URL uses code flow');
    assert.ok(connectRes.body.data.state, 'Auth URL includes signed state');
    console.log('  ✓ PASS: GET /api/integrations/salesforce/connect generates valid OAuth URL & signed state');

    // Callback validation: invalid state rejection
    const invalidCallbackRes = await request('GET', '/api/integrations/salesforce/callback?code=somecode&state=invalidstate');
    assert.strictEqual(invalidCallbackRes.status, 400);
    assert.strictEqual(invalidCallbackRes.body.success, false);
    console.log('  ✓ PASS: GET /api/integrations/salesforce/callback rejects invalid/missing OAuth state');

    // Status endpoint
    const statusRes = await request('GET', '/api/integrations/salesforce/status', null, {
      'x-workspace-id': wsA,
    });
    assert.strictEqual(statusRes.status, 200);
    assert.strictEqual(statusRes.body.data.connected, true);
    assert.strictEqual(statusRes.body.data.organizationId, '00D5g000000ABCD');
    assert.strictEqual(statusRes.body.data.organizationName, 'Alpha Corp Salesforce Org');
    assert.strictEqual(statusRes.body.data.encryptedAccessToken, undefined, 'Access token NEVER exposed in status API');
    console.log('  ✓ PASS: GET /api/integrations/salesforce/status returns sanitized org metadata without token exposure');

    // -------------------------------------------------------------
    // SECTION 4: Object Discovery & Field Describe Parsing
    // -------------------------------------------------------------
    console.log('\n4. Dynamic Metadata Discovery & Schema Parsing:');

    // Objects endpoint
    const objectsRes = await request('GET', '/api/integrations/salesforce/objects', null, {
      'x-workspace-id': wsA,
    });
    assert.strictEqual(objectsRes.status, 200);
    assert.ok(Array.isArray(objectsRes.body.data.objects), 'Returns objects array');
    const objects = objectsRes.body.data.objects;
    assert.ok(objects.some(o => o.name === 'Contact' && !o.isCustom), 'Discovered standard object Contact');
    assert.ok(objects.some(o => o.name === 'Account' && !o.isCustom), 'Discovered standard object Account');
    assert.ok(objects.some(o => o.name === 'Custom_Customer__c' && o.isCustom), 'Discovered custom object Custom_Customer__c');
    console.log('  ✓ PASS: Discovered standard and custom Salesforce objects (Standard vs Custom __c)');

    // Object fields describe endpoint
    const fieldsRes = await request('GET', '/api/integrations/salesforce/objects/Contact/fields', null, {
      'x-workspace-id': wsA,
    });
    assert.strictEqual(fieldsRes.status, 200);
    const contactFields = fieldsRes.body.data.fields;
    assert.ok(Array.isArray(contactFields));

    // Verify preservation of labels vs API names
    const lastNameField = contactFields.find(f => f.apiName === 'LastName');
    assert.ok(lastNameField, 'LastName field exists');
    assert.strictEqual(lastNameField.label, 'Last Name', 'Preserves human-friendly display label');
    assert.strictEqual(lastNameField.apiName, 'LastName', 'Preserves exact Salesforce API name');
    assert.strictEqual(lastNameField.isRequired, true, 'LastName is required according to createable/nillable rule');

    // Verify picklist values extraction
    const leadSourceField = contactFields.find(f => f.apiName === 'LeadSource');
    assert.ok(leadSourceField, 'LeadSource field exists');
    assert.ok(Array.isArray(leadSourceField.picklistValues), 'Picklist values array extracted');
    assert.ok(leadSourceField.picklistValues.includes('Web'), 'LeadSource includes Web');
    assert.ok(leadSourceField.picklistValues.includes('Trade Show'), 'LeadSource includes Trade Show');

    // Verify custom field in Contact
    const loyaltyField = contactFields.find(f => f.apiName === 'Loyalty_Tier__c');
    assert.ok(loyaltyField, 'Loyalty_Tier__c custom field exists');
    assert.strictEqual(loyaltyField.isCustom, true, 'Custom field marked as isCustom=true');
    console.log('  ✓ PASS: Field describe preserves display labels, API names, picklists, and strict required rules');

    // -------------------------------------------------------------
    // SECTION 5: Destination Schema Ingestion & List Sync
    // -------------------------------------------------------------
    console.log('\n5. Destination Schema Sync & Persistence:');

    // Sync Contact schema into workspace
    const syncRes = await request('POST', '/api/integrations/salesforce/sync', { objectApiName: 'Contact' }, {
      'x-workspace-id': wsA,
    });
    assert.strictEqual(syncRes.status, 200);
    assert.strictEqual(syncRes.body.data.objectApiName, 'Contact');
    assert.ok(syncRes.body.data.totalFields >= 8);

    // Query listDestinationSchemas to ensure the live Salesforce schema is returned alongside starter templates
    const destSchemas = await listDestinationSchemas(wsA);
    const discoveredSchema = destSchemas.find(s => s.provider === 'salesforce' && s.objectApiName === 'Contact');
    assert.ok(discoveredSchema, 'Discovered Salesforce Contact schema listed in destination schemas');
    assert.strictEqual(discoveredSchema.salesforceOrgId, '00D5g000000ABCD');
    assert.ok(discoveredSchema.fields.length >= 8, 'Discovered schema contains Contact fields');
    console.log('  ✓ PASS: Discovered Salesforce schema saved and listed dynamically for mapping');

    // -------------------------------------------------------------
    // SECTION 6: Integration with Schema Mapping Engine
    // -------------------------------------------------------------
    console.log('\n6. Schema Mapping Engine Custom Fields (__c) Normalization:');

    // Source CSV columns containing various casing and prefixes
    const csvSourceColumns = [
      { name: 'cust_name', inferredType: 'String', sampleValues: ['John Doe'] },
      { name: 'email_addr', inferredType: 'Email', sampleValues: ['john@example.com'] },
      { name: 'phone_num', inferredType: 'Phone', sampleValues: ['+1 555-0199'] },
      { name: 'loyalty_tier', inferredType: 'String', sampleValues: ['Gold'] },
    ];

    const mappingSuggestions = generateMappingSuggestions(csvSourceColumns, discoveredSchema.fields);
    assert.ok(Array.isArray(mappingSuggestions));

    const loyaltySuggestion = mappingSuggestions.find(m => m.sourceColumn === 'loyalty_tier');
    assert.ok(loyaltySuggestion, 'Loyalty tier mapped');
    assert.strictEqual(loyaltySuggestion.destinationField, 'Loyalty_Tier__c', 'Correctly mapped to custom Salesforce field Loyalty_Tier__c');
    assert.ok(loyaltySuggestion.confidence === 'High confidence' || loyaltySuggestion.confidence === 'HIGH', 'High confidence match by stripping __c suffix');
    console.log('  ✓ PASS: Mapping engine seamlessly matches source headers to custom Salesforce fields (*__c)');

    // -------------------------------------------------------------
    // SECTION 7: Destination Validation against Picklists & Length
    // -------------------------------------------------------------
    console.log('\n7. Destination Validation Engine against Picklists & Constraints:');

    const testRecords = [
      {
        _rowId: 1,
        LastName: 'Alice',
        Email: 'alice@example.com',
        Loyalty_Tier__c: 'Platinum', // Valid picklist value
      },
      {
        _rowId: 2,
        LastName: 'Bob',
        Email: 'bob@example.com',
        Loyalty_Tier__c: 'Diamond', // Invalid picklist value (allowed: Bronze, Silver, Gold, Platinum)
      },
      {
        _rowId: 3,
        LastName: '', // Missing required field!
        Email: 'carol@example.com',
        Loyalty_Tier__c: 'Gold',
      },
    ];

    const activeMappings = [
      { sourceColumn: 'cust_name', destinationField: 'LastName' },
      { sourceColumn: 'email_addr', destinationField: 'Email' },
      { sourceColumn: 'loyalty_tier', destinationField: 'Loyalty_Tier__c' },
    ];

    const validationResult = validateTransformedRecords(testRecords, discoveredSchema, activeMappings, {
      uniqueFields: ['Email'],
    });

    assert.strictEqual(validationResult.summary.totalRecords, 3);
    assert.strictEqual(validationResult.summary.readyCount, 1, 'Row 1 is ready');
    assert.strictEqual(validationResult.summary.blockedCount, 2, 'Row 2 & 3 are blocked');

    const row2 = validationResult.validatedRecords.find(r => r._rowNumber === 2);
    assert.ok(row2._validationIssues.some(e => e.field === 'Loyalty_Tier__c' && e.issueType === 'INVALID_PICKLIST_OPTION'), 'Row 2 flagged for invalid picklist option "Diamond"');

    const row3 = validationResult.validatedRecords.find(r => r._rowNumber === 3);
    assert.ok(row3._validationIssues.some(e => e.field === 'LastName' && e.issueType === 'REQUIRED_FIELD_MISSING'), 'Row 3 flagged for missing required LastName');
    console.log('  ✓ PASS: Destination validation engine validates against Salesforce picklists and required constraints');

    // -------------------------------------------------------------
    // SECTION 8: Disconnect Behavior
    // -------------------------------------------------------------
    console.log('\n8. Disconnect Behavior:');

    const disconnectRes = await request('POST', '/api/integrations/salesforce/disconnect', {}, {
      'x-workspace-id': wsA,
    });
    assert.strictEqual(disconnectRes.status, 200);
    assert.strictEqual(disconnectRes.body.success, true);

    const postDisconnectStatus = await request('GET', '/api/integrations/salesforce/status', null, {
      'x-workspace-id': wsA,
    });
    assert.strictEqual(postDisconnectStatus.status, 200);
    assert.strictEqual(postDisconnectStatus.body.data.connected, false);
    console.log('  ✓ PASS: Disconnect clears connection securely and resets workspace state');

    console.log('\n================================================================');
    console.log('  ALL SALESFORCE DYNAMIC DISCOVERY & INTEGRATION TESTS PASSED!');
    console.log('================================================================\n');

  } catch (err) {
    console.error('\n❌ TEST FAILURE:', err);
    process.exit(1);
  } finally {
    if (server) server.close();
    process.exit(0);
  }
}

runSalesforceTests();
