/**
 * ClientSync Mapping Configurations & Templates Repository
 * Dual-mode: Prisma PostgreSQL with resilient in-memory fallback store.
 */

import { prisma } from '../config/db.js';
import { logger } from '../utils/logger.js';
import { checkPrismaStatus } from './store.js';

// In-Memory store for mapping templates
export const memoryTemplates = new Map();

// In-Memory store for active mapping configurations
export const memoryMappingConfigs = new Map();

/**
 * List saved mapping templates for workspace
 */
export async function listMappingTemplates(workspaceId = 'ws-default') {
  const isOnline = await checkPrismaStatus(prisma);

  if (isOnline) {
    try {
      const templates = await prisma.mappingTemplate.findMany({
        where: { workspaceId },
        include: { destinationSchema: true },
        orderBy: { updatedAt: 'desc' },
      });
      if (templates && templates.length > 0) return templates;
    } catch (err) {
      logger.warn(`Prisma listMappingTemplates error: ${err.message}.`);
    }
  }

  const result = [];
  for (const t of memoryTemplates.values()) {
    if (t.workspaceId === workspaceId) {
      result.push(t);
    }
  }
  return result;
}

/**
 * Find matching template by source schema signature
 */
export async function findTemplateBySignature(workspaceId, signature) {
  if (!signature) return null;

  for (const t of memoryTemplates.values()) {
    if (t.workspaceId === workspaceId && t.sourceSignature === signature) {
      return t;
    }
  }
  return null;
}

/**
 * Save reusable mapping template
 */
export async function saveMappingTemplate({ workspaceId, name, description, sourceSignature, destinationSchemaId, mappings }) {
  const id = `tmpl-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date();

  const templateObj = {
    id,
    workspaceId,
    name: name.trim(),
    description: description || null,
    sourceSignature,
    destinationSchemaId,
    mappingsJson: mappings,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  memoryTemplates.set(id, templateObj);
  return templateObj;
}

/**
 * Delete mapping template
 */
export async function deleteMappingTemplate(templateId) {
  const deleted = memoryTemplates.delete(templateId);
  return { success: deleted, id: templateId };
}

/**
 * Save or update active mapping configuration for an import
 */
export async function saveMappingConfiguration({
  workspaceId,
  importId,
  destinationSchemaId,
  name,
  status = 'CONFIRMED',
  mappings = [],
}) {
  const id = `mapcfg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date();

  const configObj = {
    id,
    workspaceId,
    importId: importId || null,
    destinationSchemaId,
    name: name || 'Custom Field Mapping',
    status,
    fieldMappings: mappings.map((m, idx) => ({
      id: `fm-${Date.now()}-${idx}`,
      sourceColumn: m.sourceColumn,
      sourceType: m.sourceType || 'String',
      destinationField: m.destinationField,
      destinationType: m.destinationType || 'String',
      confidence: m.confidence || 'High confidence',
      score: m.score || 1.0,
      isConfirmed: true,
      defaultValue: m.defaultValue || '',
    })),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  memoryMappingConfigs.set(id, configObj);
  return configObj;
}

/**
 * Get mapping configuration by ID or importId
 */
export async function getMappingConfigurationByImportId(importId) {
  for (const cfg of memoryMappingConfigs.values()) {
    if (cfg.importId === importId) {
      return cfg;
    }
  }
  return null;
}
