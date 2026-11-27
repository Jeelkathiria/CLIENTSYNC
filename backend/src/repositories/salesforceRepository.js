import { prisma } from '../config/db.js';
import { logger } from '../utils/logger.js';
import { checkPrismaStatus } from './store.js';
import { encryptToken } from '../utils/cryptoHelper.js';

// In-memory store for fallback / offline testing
export const memorySalesforceConnections = new Map();
export const memorySalesforceSchemas = new Map();

/**
 * Retrieves the active Salesforce connection for a given workspace.
 */
export async function findConnectionByWorkspaceId(workspaceId) {
  if (!workspaceId) return null;
  const isOnline = await checkPrismaStatus(prisma);

  if (isOnline) {
    try {
      return await prisma.salesforceConnection.findUnique({
        where: { workspaceId },
      });
    } catch (err) {
      logger.warn(`Prisma findUnique salesforceConnection error: ${err.message}. Falling back to memory.`);
    }
  }

  return memorySalesforceConnections.get(workspaceId) || null;
}

/**
 * Persists or updates a Salesforce connection.
 */
export async function saveConnection({
  workspaceId,
  connectedBy,
  organizationId,
  organizationName,
  instanceUrl,
  loginUrl = 'https://login.salesforce.com',
  accessToken,
  refreshToken,
  encryptedAccessToken,
  encryptedRefreshToken,
  tokenExpiry,
  status = 'CONNECTED',
  environment = 'production',
  userEmail,
  userName,
  userId,
  metadataSummary,
}) {
  const isOnline = await checkPrismaStatus(prisma);

  const finalEncryptedAccess = encryptedAccessToken || (accessToken ? encryptToken(accessToken) : null);
  const finalEncryptedRefresh = encryptedRefreshToken || (refreshToken ? encryptToken(refreshToken) : null);

  const connectionData = {
    workspaceId,
    connectedBy,
    organizationId,
    organizationName: organizationName || null,
    instanceUrl,
    loginUrl,
    encryptedAccessToken: finalEncryptedAccess,
    encryptedRefreshToken: finalEncryptedRefresh,
    tokenExpiry: tokenExpiry ? new Date(tokenExpiry) : null,
    status,
    environment,
    userEmail: userEmail || null,
    userName: userName || null,
    userId: userId || null,
    metadataSummary: metadataSummary || null,
    lastSyncedAt: new Date(),
  };

  if (isOnline) {
    try {
      return await prisma.salesforceConnection.upsert({
        where: { workspaceId },
        update: {
          ...connectionData,
          updatedAt: new Date(),
        },
        create: {
          ...connectionData,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      });
    } catch (err) {
      logger.warn(`Prisma upsert salesforceConnection error: ${err.message}. Storing in memory.`);
    }
  }

  // Memory fallback
  const existing = memorySalesforceConnections.get(workspaceId);
  const record = {
    id: existing?.id || `sf-conn-${Date.now()}`,
    ...connectionData,
    createdAt: existing?.createdAt || new Date(),
    updatedAt: new Date(),
  };
  memorySalesforceConnections.set(workspaceId, record);
  return record;
}

/**
 * Updates the connection status or token for an existing connection.
 */
export async function updateConnectionTokens(workspaceId, {
  accessToken,
  refreshToken,
  encryptedAccessToken,
  encryptedRefreshToken,
  tokenExpiry,
  status = 'CONNECTED',
  lastSyncedAt,
}) {
  const isOnline = await checkPrismaStatus(prisma);
  const updateData = {
    status,
    updatedAt: new Date(),
  };
  const encAccess = encryptedAccessToken || (accessToken ? encryptToken(accessToken) : undefined);
  const encRefresh = encryptedRefreshToken || (refreshToken ? encryptToken(refreshToken) : undefined);

  if (encAccess) updateData.encryptedAccessToken = encAccess;
  if (encRefresh) updateData.encryptedRefreshToken = encRefresh;
  if (tokenExpiry) updateData.tokenExpiry = new Date(tokenExpiry);
  if (lastSyncedAt) updateData.lastSyncedAt = new Date(lastSyncedAt);

  if (isOnline) {
    try {
      return await prisma.salesforceConnection.update({
        where: { workspaceId },
        data: updateData,
      });
    } catch (err) {
      logger.warn(`Prisma update salesforceConnection error: ${err.message}`);
    }
  }

  const existing = memorySalesforceConnections.get(workspaceId);
  if (existing) {
    const updated = { ...existing, ...updateData };
    memorySalesforceConnections.set(workspaceId, updated);
    return updated;
  }
  return null;
}

/**
 * Disconnects and deletes a Salesforce connection for a workspace.
 */
export async function deleteConnection(workspaceId) {
  const isOnline = await checkPrismaStatus(prisma);

  if (isOnline) {
    try {
      await prisma.salesforceConnection.deleteMany({
        where: { workspaceId },
      });
    } catch (err) {
      logger.warn(`Prisma delete salesforceConnection error: ${err.message}`);
    }
  }

  const deleted = memorySalesforceConnections.delete(workspaceId);
  return { success: true, deleted };
}

/**
 * Persists a discovered Salesforce Object Schema and its fields into DestinationSchema / DestinationField.
 */
export async function saveDiscoveredSalesforceSchema({
  workspaceId,
  organizationId,
  objectApiName,
  objectLabel,
  isCustomObject = false,
  fields = [],
}) {
  const isOnline = await checkPrismaStatus(prisma);
  const schemaName = `Salesforce: ${objectLabel} (${objectApiName})`;
  const description = `Live discovered Salesforce ${isCustomObject ? 'custom' : 'standard'} object schema from Org ${organizationId}.`;

  if (isOnline) {
    try {
      // Find existing schema for this workspace and objectApiName
      let schema = await prisma.destinationSchema.findFirst({
        where: {
          workspaceId,
          provider: 'salesforce',
          objectApiName,
        },
      });

      if (schema) {
        schema = await prisma.destinationSchema.update({
          where: { id: schema.id },
          data: {
            name: schemaName,
            description,
            salesforceOrgId: organizationId,
            objectLabel,
            isCustomObject,
            lastSyncedAt: new Date(),
            updatedAt: new Date(),
          },
        });
      } else {
        schema = await prisma.destinationSchema.create({
          data: {
            workspaceId,
            name: schemaName,
            description,
            isTemplate: false,
            provider: 'salesforce',
            salesforceOrgId: organizationId,
            objectApiName,
            objectLabel,
            isCustomObject,
            lastSyncedAt: new Date(),
          },
        });
      }

      // Existing fields in DB
      const existingFields = await prisma.destinationField.findMany({
        where: { schemaId: schema.id },
      });
      const existingFieldMap = new Map(existingFields.map(f => [f.name, f]));
      const newFieldNames = new Set(fields.map(f => f.name));

      // Mark removed fields as inactive
      for (const ef of existingFields) {
        if (!newFieldNames.has(ef.name) && ef.isActive) {
          await prisma.destinationField.update({
            where: { id: ef.id },
            data: { isActive: false, updatedAt: new Date() },
          });
        }
      }

      // Upsert current fields
      for (let i = 0; i < fields.length; i++) {
        const f = fields[i];
        const existingField = existingFieldMap.get(f.name);

        const fieldData = {
          label: f.label || f.name,
          apiName: f.apiName || f.name,
          dataType: f.dataType || 'String',
          isRequired: !!f.isRequired,
          isCustom: !!f.isCustom,
          isCreateable: f.isCreateable !== undefined ? !!f.isCreateable : true,
          isUpdateable: f.isUpdateable !== undefined ? !!f.isUpdateable : true,
          isCalculated: !!f.isCalculated,
          isNillable: f.isNillable !== undefined ? !!f.isNillable : true,
          length: f.length !== undefined ? f.length : null,
          precision: f.precision !== undefined ? f.precision : null,
          scale: f.scale !== undefined ? f.scale : null,
          defaultValue: f.defaultValue || null,
          picklistValues: f.picklistValues || null,
          restrictedPicklist: !!f.restrictedPicklist,
          relationshipName: f.relationshipName || null,
          referenceTo: f.referenceTo || null,
          description: f.description || null,
          orderIndex: i + 1,
          isActive: true,
          updatedAt: new Date(),
        };

        if (existingField) {
          await prisma.destinationField.update({
            where: { id: existingField.id },
            data: fieldData,
          });
        } else {
          await prisma.destinationField.create({
            data: {
              schemaId: schema.id,
              name: f.name,
              ...fieldData,
              createdAt: new Date(),
            },
          });
        }
      }

      // Retrieve full updated schema with fields
      return await prisma.destinationSchema.findUnique({
        where: { id: schema.id },
        include: {
          fields: {
            where: { isActive: true },
            orderBy: { orderIndex: 'asc' },
          },
        },
      });
    } catch (err) {
      logger.warn(`Prisma saveDiscoveredSalesforceSchema error: ${err.message}. Using memory store.`);
    }
  }

  // Resilient In-Memory Schema Persistence
  const schemaId = `sf-schema-${workspaceId}-${objectApiName}`;
  const existing = memorySalesforceSchemas.get(schemaId);
  const now = new Date();

  const formattedFields = fields.map((f, i) => ({
    id: `sf-field-${objectApiName}-${f.name}`,
    schemaId,
    name: f.name,
    apiName: f.apiName || f.name,
    label: f.label || f.name,
    dataType: f.dataType || 'String',
    isRequired: !!f.isRequired,
    isCustom: !!f.isCustom,
    isCreateable: f.isCreateable !== undefined ? !!f.isCreateable : true,
    isUpdateable: f.isUpdateable !== undefined ? !!f.isUpdateable : true,
    isCalculated: !!f.isCalculated,
    isNillable: f.isNillable !== undefined ? !!f.isNillable : true,
    length: f.length !== undefined ? f.length : null,
    precision: f.precision !== undefined ? f.precision : null,
    scale: f.scale !== undefined ? f.scale : null,
    defaultValue: f.defaultValue || null,
    picklistValues: f.picklistValues || null,
    restrictedPicklist: !!f.restrictedPicklist,
    relationshipName: f.relationshipName || null,
    referenceTo: f.referenceTo || null,
    description: f.description || null,
    orderIndex: i + 1,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  }));

  const savedSchema = {
    id: schemaId,
    workspaceId,
    name: schemaName,
    description,
    isTemplate: false,
    provider: 'salesforce',
    salesforceOrgId: organizationId,
    objectApiName,
    objectLabel,
    isCustomObject,
    lastSyncedAt: now,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
    fields: formattedFields,
  };

  memorySalesforceSchemas.set(schemaId, savedSchema);
  return savedSchema;
}

/**
 * Retrieves all Salesforce schemas for a workspace.
 */
export async function findSalesforceSchemasByWorkspaceId(workspaceId) {
  const isOnline = await checkPrismaStatus(prisma);

  if (isOnline) {
    try {
      return await prisma.destinationSchema.findMany({
        where: {
          workspaceId,
          provider: 'salesforce',
        },
        include: {
          fields: {
            where: { isActive: true },
            orderBy: { orderIndex: 'asc' },
          },
        },
        orderBy: { updatedAt: 'desc' },
      });
    } catch (err) {
      logger.warn(`Prisma findMany salesforce schemas error: ${err.message}`);
    }
  }

  // Memory fallback
  return Array.from(memorySalesforceSchemas.values()).filter(s => s.workspaceId === workspaceId);
}
