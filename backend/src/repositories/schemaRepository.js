/**
 * ClientSync Destination Schema Repository
 * Dual-mode: Prisma PostgreSQL with automatic fallback to resilient in-memory store.
 */

import { prisma } from '../config/db.js';
import { logger } from '../utils/logger.js';
import { checkPrismaStatus } from './store.js';
import { memorySalesforceSchemas } from './salesforceRepository.js';

// Predefined Built-in Starter Templates
export const STARTER_TEMPLATES = [
  {
    id: 'tmpl-salesforce-contacts',
    name: 'Salesforce Contacts',
    description: 'Standard Salesforce CRM Contact object schema with primary identification and address fields.',
    isTemplate: true,
    templateKey: 'salesforce_contacts',
    fields: [
      { id: 'sf-1', name: 'FirstName', label: 'First Name', dataType: 'String', isRequired: false, defaultValue: '', orderIndex: 1 },
      { id: 'sf-2', name: 'LastName', label: 'Last Name', dataType: 'String', isRequired: true, defaultValue: '', orderIndex: 2 },
      { id: 'sf-3', name: 'Email', label: 'Email', dataType: 'Email', isRequired: true, defaultValue: '', orderIndex: 3 },
      { id: 'sf-4', name: 'Phone', label: 'Phone', dataType: 'Phone', isRequired: false, defaultValue: '', orderIndex: 4 },
      { id: 'sf-5', name: 'Title', label: 'Title / Role', dataType: 'String', isRequired: false, defaultValue: '', orderIndex: 5 },
      { id: 'sf-6', name: 'Department', label: 'Department', dataType: 'String', isRequired: false, defaultValue: '', orderIndex: 6 },
      { id: 'sf-7', name: 'MailingStreet', label: 'Mailing Street', dataType: 'String', isRequired: false, defaultValue: '', orderIndex: 7 },
      { id: 'sf-8', name: 'MailingCity', label: 'Mailing City', dataType: 'String', isRequired: false, defaultValue: '', orderIndex: 8 },
      { id: 'sf-9', name: 'MailingState', label: 'Mailing State', dataType: 'String', isRequired: false, defaultValue: '', orderIndex: 9 },
      { id: 'sf-10', name: 'MailingPostalCode', label: 'Postal Code / Zip', dataType: 'String', isRequired: false, defaultValue: '', orderIndex: 10 },
      { id: 'sf-11', name: 'LeadSource', label: 'Lead Source', dataType: 'String', isRequired: false, defaultValue: 'Web', orderIndex: 11 },
      { id: 'sf-12', name: 'CreatedDate', label: 'Created Date', dataType: 'Date', isRequired: false, defaultValue: '', orderIndex: 12 },
    ],
  },
  {
    id: 'tmpl-hubspot-contacts',
    name: 'HubSpot Contacts',
    description: 'Standard HubSpot CRM Contacts schema with lifecycle stage and marketing property definitions.',
    isTemplate: true,
    templateKey: 'hubspot_contacts',
    fields: [
      { id: 'hs-1', name: 'firstname', label: 'First Name', dataType: 'String', isRequired: false, defaultValue: '', orderIndex: 1 },
      { id: 'hs-2', name: 'lastname', label: 'Last Name', dataType: 'String', isRequired: false, defaultValue: '', orderIndex: 2 },
      { id: 'hs-3', name: 'email', label: 'Email Address', dataType: 'Email', isRequired: true, defaultValue: '', orderIndex: 3 },
      { id: 'hs-4', name: 'phone', label: 'Phone Number', dataType: 'Phone', isRequired: false, defaultValue: '', orderIndex: 4 },
      { id: 'hs-5', name: 'jobtitle', label: 'Job Title', dataType: 'String', isRequired: false, defaultValue: '', orderIndex: 5 },
      { id: 'hs-6', name: 'company', label: 'Company Name', dataType: 'String', isRequired: false, defaultValue: '', orderIndex: 6 },
      { id: 'hs-7', name: 'lifecyclestage', label: 'Lifecycle Stage', dataType: 'String', isRequired: false, defaultValue: 'lead', orderIndex: 7 },
      { id: 'hs-8', name: 'hs_lead_status', label: 'Lead Status', dataType: 'String', isRequired: false, defaultValue: 'NEW', orderIndex: 8 },
      { id: 'hs-9', name: 'city', label: 'City', dataType: 'String', isRequired: false, defaultValue: '', orderIndex: 9 },
      { id: 'hs-10', name: 'state', label: 'State / Region', dataType: 'String', isRequired: false, defaultValue: '', orderIndex: 10 },
      { id: 'hs-11', name: 'zip', label: 'Postal Code', dataType: 'String', isRequired: false, defaultValue: '', orderIndex: 11 },
      { id: 'hs-12', name: 'createdate', label: 'Creation Date', dataType: 'Date', isRequired: false, defaultValue: '', orderIndex: 12 },
    ],
  },
  {
    id: 'tmpl-zoho-leads',
    name: 'Zoho CRM Leads',
    description: 'Standard Zoho CRM Leads schema including required company affiliation and revenue fields.',
    isTemplate: true,
    templateKey: 'zoho_leads',
    fields: [
      { id: 'zo-1', name: 'First_Name', label: 'First Name', dataType: 'String', isRequired: false, defaultValue: '', orderIndex: 1 },
      { id: 'zo-2', name: 'Last_Name', label: 'Last Name', dataType: 'String', isRequired: true, defaultValue: '', orderIndex: 2 },
      { id: 'zo-3', name: 'Email', label: 'Email', dataType: 'Email', isRequired: true, defaultValue: '', orderIndex: 3 },
      { id: 'zo-4', name: 'Phone', label: 'Phone', dataType: 'Phone', isRequired: false, defaultValue: '', orderIndex: 4 },
      { id: 'zo-5', name: 'Company', label: 'Company', dataType: 'String', isRequired: true, defaultValue: '', orderIndex: 5 },
      { id: 'zo-6', name: 'Designation', label: 'Designation / Title', dataType: 'String', isRequired: false, defaultValue: '', orderIndex: 6 },
      { id: 'zo-7', name: 'Lead_Source', label: 'Lead Source', dataType: 'String', isRequired: false, defaultValue: 'Online Store', orderIndex: 7 },
      { id: 'zo-8', name: 'Lead_Status', label: 'Lead Status', dataType: 'String', isRequired: false, defaultValue: 'Not Contacted', orderIndex: 8 },
      { id: 'zo-9', name: 'City', label: 'City', dataType: 'String', isRequired: false, defaultValue: '', orderIndex: 9 },
      { id: 'zo-10', name: 'State', label: 'State', dataType: 'String', isRequired: false, defaultValue: '', orderIndex: 10 },
      { id: 'zo-11', name: 'Zip_Code', label: 'Zip Code', dataType: 'String', isRequired: false, defaultValue: '', orderIndex: 11 },
      { id: 'zo-12', name: 'Annual_Revenue', label: 'Annual Revenue', dataType: 'Decimal', isRequired: false, defaultValue: '0.00', orderIndex: 12 },
    ],
  },
  {
    id: 'tmpl-dynamics-contacts',
    name: 'Microsoft Dynamics 365 Contacts',
    description: 'Common Microsoft Dynamics 365 contact entity attributes and primary identifiers.',
    isTemplate: true,
    templateKey: 'dynamics_contacts',
    fields: [
      { id: 'ms-1', name: 'firstname', label: 'First Name', dataType: 'String', isRequired: false, defaultValue: '', orderIndex: 1 },
      { id: 'ms-2', name: 'lastname', label: 'Last Name', dataType: 'String', isRequired: true, defaultValue: '', orderIndex: 2 },
      { id: 'ms-3', name: 'emailaddress1', label: 'Primary Email', dataType: 'Email', isRequired: true, defaultValue: '', orderIndex: 3 },
      { id: 'ms-4', name: 'telephone1', label: 'Business Phone', dataType: 'Phone', isRequired: false, defaultValue: '', orderIndex: 4 },
      { id: 'ms-5', name: 'jobtitle', label: 'Job Title', dataType: 'String', isRequired: false, defaultValue: '', orderIndex: 5 },
      { id: 'ms-6', name: 'parentcustomerid', label: 'Account / Company', dataType: 'String', isRequired: false, defaultValue: '', orderIndex: 6 },
      { id: 'ms-7', name: 'address1_city', label: 'City', dataType: 'String', isRequired: false, defaultValue: '', orderIndex: 7 },
      { id: 'ms-8', name: 'address1_stateorprovince', label: 'State / Province', dataType: 'String', isRequired: false, defaultValue: '', orderIndex: 8 },
      { id: 'ms-9', name: 'address1_postalcode', label: 'Postal Code', dataType: 'String', isRequired: false, defaultValue: '', orderIndex: 9 },
      { id: 'ms-10', name: 'birthdate', label: 'Birthdate', dataType: 'Date', isRequired: false, defaultValue: '', orderIndex: 10 },
    ],
  },
];

// In-Memory store for custom destination schemas
export const memorySchemas = new Map();

// Initialize starter templates in memory store
STARTER_TEMPLATES.forEach(t => {
  memorySchemas.set(t.id, {
    ...t,
    workspaceId: 'global',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
});

/**
 * List destination schemas for workspace (includes built-in starter templates + custom)
 */
export async function listDestinationSchemas(workspaceId = 'ws-default') {
  const isOnline = await checkPrismaStatus(prisma);

  if (isOnline) {
    try {
      const dbSchemas = await prisma.destinationSchema.findMany({
        where: {
          OR: [
            { workspaceId },
            { isTemplate: true },
          ],
        },
        include: {
          fields: {
            orderBy: { orderIndex: 'asc' },
          },
        },
        orderBy: [{ isTemplate: 'desc' }, { createdAt: 'desc' }],
      });

      if (dbSchemas && dbSchemas.length > 0) {
        return dbSchemas;
      }
    } catch (err) {
      logger.warn(`Prisma listDestinationSchemas error: ${err.message}. Using resilient memory store.`);
    }
  }

  // Fallback: return memory schemas matching workspace or templates + discovered Salesforce schemas
  const result = [];
  for (const s of memorySchemas.values()) {
    if (s.isTemplate || s.workspaceId === workspaceId || s.workspaceId === 'global') {
      result.push(s);
    }
  }
  for (const sf of memorySalesforceSchemas.values()) {
    if (sf.workspaceId === workspaceId) {
      result.push(sf);
    }
  }
  return result;
}

/**
 * Get single destination schema by ID
 */
export async function getDestinationSchemaById(schemaId) {
  const isOnline = await checkPrismaStatus(prisma);

  if (isOnline) {
    try {
      const schema = await prisma.destinationSchema.findUnique({
        where: { id: schemaId },
        include: {
          fields: { orderBy: { orderIndex: 'asc' } },
        },
      });
      if (schema) return schema;
    } catch (err) {
      logger.warn(`Prisma getDestinationSchemaById error: ${err.message}.`);
    }
  }

  return memorySchemas.get(schemaId) || memorySalesforceSchemas.get(schemaId) || null;
}

/**
 * Create custom destination schema with fields
 */
export async function createDestinationSchema({ workspaceId, name, description, fields = [] }) {
  const isOnline = await checkPrismaStatus(prisma);
  const id = `schema-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date();

  const formattedFields = fields.map((f, idx) => ({
    id: f.id || `field-${Date.now()}-${idx}`,
    name: f.name.trim(),
    label: f.label ? f.label.trim() : f.name.trim(),
    dataType: f.dataType || 'String',
    isRequired: !!f.isRequired,
    defaultValue: f.defaultValue !== undefined ? String(f.defaultValue) : '',
    orderIndex: f.orderIndex !== undefined ? f.orderIndex : idx + 1,
  }));

  if (isOnline) {
    try {
      const created = await prisma.destinationSchema.create({
        data: {
          id,
          workspaceId,
          name: name.trim(),
          description: description || null,
          isTemplate: false,
          fields: {
            create: formattedFields.map(f => ({
              id: f.id,
              name: f.name,
              label: f.label,
              dataType: f.dataType,
              isRequired: f.isRequired,
              defaultValue: f.defaultValue,
              orderIndex: f.orderIndex,
            })),
          },
        },
        include: {
          fields: { orderBy: { orderIndex: 'asc' } },
        },
      });
      return created;
    } catch (err) {
      logger.warn(`Prisma createDestinationSchema error: ${err.message}. Saving to resilient store.`);
    }
  }

  const memorySchema = {
    id,
    workspaceId,
    name: name.trim(),
    description: description || null,
    isTemplate: false,
    fields: formattedFields,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  memorySchemas.set(id, memorySchema);
  return memorySchema;
}

/**
 * Update custom destination schema
 */
export async function updateDestinationSchema(schemaId, { name, description, fields = [] }) {
  const now = new Date();
  const existing = memorySchemas.get(schemaId);

  if (existing && existing.isTemplate) {
    throw new Error('Cannot directly modify built-in starter templates. Create a customized copy instead.');
  }

  const formattedFields = fields.map((f, idx) => ({
    id: f.id || `field-${Date.now()}-${idx}`,
    name: f.name.trim(),
    label: f.label ? f.label.trim() : f.name.trim(),
    dataType: f.dataType || 'String',
    isRequired: !!f.isRequired,
    defaultValue: f.defaultValue !== undefined ? String(f.defaultValue) : '',
    orderIndex: f.orderIndex !== undefined ? f.orderIndex : idx + 1,
  }));

  const updatedSchema = {
    ...(existing || {}),
    id: schemaId,
    name: name ? name.trim() : existing?.name,
    description: description !== undefined ? description : existing?.description,
    fields: formattedFields,
    updatedAt: now.toISOString(),
  };

  memorySchemas.set(schemaId, updatedSchema);
  return updatedSchema;
}

/**
 * Delete custom destination schema
 */
export async function deleteDestinationSchema(schemaId) {
  const existing = memorySchemas.get(schemaId);
  if (existing && existing.isTemplate) {
    throw new Error('Cannot delete built-in starter templates.');
  }

  memorySchemas.delete(schemaId);
  return { success: true, id: schemaId };
}
