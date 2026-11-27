import assert from 'node:assert';
import http from 'node:http';
import app from '../src/app.js';
import { STARTER_TEMPLATES } from '../src/repositories/schemaRepository.js';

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

async function runSchemaTests() {
  console.log('\n--- [TEST SUITE] ClientSync Schema Mapping Engine & Templates ---');

  server = app.listen(0);
  const port = server.address().port;
  baseUrl = `http://localhost:${port}`;

  try {
    // 1. List Starter Templates
    const listRes = await request('GET', '/api/schemas/destination');
    assert.strictEqual(listRes.status, 200, 'GET /api/schemas/destination returns 200');
    assert.strictEqual(listRes.body.success, true);
    assert.ok(Array.isArray(listRes.body.data), 'Returns schemas array');
    assert.ok(listRes.body.data.length >= 4, 'Includes at least 4 starter templates');
    console.log('  ✓ PASS: GET /api/schemas/destination returns all built-in starter templates');

    // Verify starter templates present
    const templateNames = listRes.body.data.map(s => s.name);
    assert.ok(templateNames.includes('Salesforce Contacts'), 'Salesforce Contacts exists');
    assert.ok(templateNames.includes('HubSpot Contacts'), 'HubSpot Contacts exists');
    assert.ok(templateNames.includes('Zoho CRM Leads'), 'Zoho CRM Leads exists');
    assert.ok(templateNames.includes('Microsoft Dynamics 365 Contacts'), 'Dynamics 365 exists');
    console.log('  ✓ PASS: Built-in starter templates (Salesforce, HubSpot, Zoho, Dynamics) verified');

    // 2. Create Custom Destination Schema
    const customSchemaPayload = {
      name: 'Custom ERP Leads',
      description: 'Custom ERP lead ingestion schema',
      fields: [
        { name: 'lead_id', label: 'Lead ID', dataType: 'String', isRequired: true },
        { name: 'full_name', label: 'Full Name', dataType: 'String', isRequired: true },
        { name: 'work_email', label: 'Work Email', dataType: 'Email', isRequired: true },
        { name: 'contact_number', label: 'Contact Number', dataType: 'Phone', isRequired: false },
        { name: 'lead_score', label: 'Lead Score', dataType: 'Integer', isRequired: false, defaultValue: '0' },
      ],
    };
    const createRes = await request('POST', '/api/schemas/destination', customSchemaPayload);
    assert.strictEqual(createRes.status, 201, 'POST /api/schemas/destination returns 201 Created');
    assert.strictEqual(createRes.body.data.name, 'Custom ERP Leads');
    assert.strictEqual(createRes.body.data.fields.length, 5);
    const customSchemaId = createRes.body.data.id;
    console.log('  ✓ PASS: POST /api/schemas/destination creates custom schema with validation');

    // 3. Test Automatic Mapping Suggestion Engine
    // Real CRM alias testing: cust_name -> full_name, cust_email -> email_address, mobile_no -> phone
    const sfTemplate = listRes.body.data.find(s => s.templateKey === 'salesforce_contacts');
    const autoSuggestPayload = {
      schemaId: sfTemplate.id,
      sourceColumns: [
        { name: 'cust_name', detectedType: 'String', sampleValues: ['Jeel Kathiria', 'Alex Rivera'] },
        { name: 'cust_email', detectedType: 'Email', sampleValues: ['jeel@gmail.com', 'alex@corp.com'] },
        { name: 'mobile_no', detectedType: 'Phone', sampleValues: ['9876543210', '+1-555-0199'] },
        { name: 'joining_date', detectedType: 'Date', sampleValues: ['2026-11-25', '2026-10-12'] },
        { name: 'unknown_notes', detectedType: 'String', sampleValues: ['Some VIP client remark'] },
      ],
    };

    const suggestRes = await request('POST', '/api/schemas/map-suggest', autoSuggestPayload);
    assert.strictEqual(suggestRes.status, 200, 'POST /api/schemas/map-suggest returns 200');
    assert.strictEqual(suggestRes.body.success, true);
    const suggestions = suggestRes.body.data.suggestions;

    // Verify cust_email mapped to Email with High confidence
    const emailSug = suggestions.find(s => s.sourceColumn === 'cust_email');
    assert.ok(emailSug, 'cust_email suggestion generated');
    assert.strictEqual(emailSug.destinationField, 'Email');
    assert.strictEqual(emailSug.confidence, 'High confidence');

    // Verify mobile_no mapped to Phone with High confidence
    const phoneSug = suggestions.find(s => s.sourceColumn === 'mobile_no');
    assert.ok(phoneSug, 'mobile_no suggestion generated');
    assert.strictEqual(phoneSug.destinationField, 'Phone');
    assert.strictEqual(phoneSug.confidence, 'High confidence');

    // Verify joining_date mapped to CreatedDate
    const dateSug = suggestions.find(s => s.sourceColumn === 'joining_date');
    assert.ok(dateSug, 'joining_date suggestion generated');
    assert.strictEqual(dateSug.destinationField, 'CreatedDate');

    console.log('  ✓ PASS: Multi-signal automatic mapping engine accurately maps aliases (cust_email -> Email, mobile_no -> Phone, joining_date -> CreatedDate)');

    // 4. Test Collision / Duplicate Destination Field Detection
    const invalidMappingPayload = {
      destinationFields: sfTemplate.fields,
      mappings: [
        { sourceColumn: 'cust_email', destinationField: 'Email', sourceType: 'Email', destinationType: 'Email' },
        { sourceColumn: 'alt_email', destinationField: 'Email', sourceType: 'Email', destinationType: 'Email' }, // DUPLICATE COLLISION!
      ],
    };

    const validateRes = await request('POST', '/api/schemas/validate-mapping', invalidMappingPayload);
    assert.strictEqual(validateRes.status, 200);
    assert.strictEqual(validateRes.body.data.isValid, false, 'Validation flags duplicate collision as invalid');
    assert.ok(validateRes.body.data.duplicateCollisions.length > 0, 'Detects Email duplicate collision');
    assert.ok(validateRes.body.data.unmappedRequiredFields.length > 0, 'Flags missing required LastName field');
    console.log('  ✓ PASS: Mapping validator successfully detects collisions and unmapped required fields');

    // 5. Test Saving & Matching Mapping Templates
    const templateSavePayload = {
      name: 'Standard CRM Export Template',
      sourceSignature: 'cust_email:Email|cust_name:String|joining_date:Date|mobile_no:Phone',
      destinationSchemaId: sfTemplate.id,
      mappings: [
        { sourceColumn: 'cust_name', destinationField: 'LastName' },
        { sourceColumn: 'cust_email', destinationField: 'Email' },
        { sourceColumn: 'mobile_no', destinationField: 'Phone' },
      ],
    };

    const saveTmplRes = await request('POST', '/api/schemas/templates', templateSavePayload);
    assert.strictEqual(saveTmplRes.status, 201, 'POST /api/schemas/templates returns 201');
    assert.strictEqual(saveTmplRes.body.data.name, 'Standard CRM Export Template');
    const templateId = saveTmplRes.body.data.id;
    console.log('  ✓ PASS: Mapping template saved with source schema signature');

    // Test Signature Matcher
    const matchRes = await request('POST', '/api/schemas/templates/match', {
      sourceSignature: 'cust_email:Email|cust_name:String|joining_date:Date|mobile_no:Phone',
    });
    assert.strictEqual(matchRes.status, 200);
    assert.strictEqual(matchRes.body.data.hasMatch, true);
    assert.strictEqual(matchRes.body.data.template.id, templateId);
    console.log('  ✓ PASS: Template signature matcher finds compatible template for subsequent uploads');

    console.log('\nSchema & Mapping Engine Test Summary: All tests passed successfully!\n');
  } finally {
    server.close();
  }
}

runSchemaTests().catch((err) => {
  console.error('❌ Schema tests failed:', err);
  if (server) server.close();
  process.exit(1);
});
