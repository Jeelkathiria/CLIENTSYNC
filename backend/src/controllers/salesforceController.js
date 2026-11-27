import {
  getAuthorizationUrl,
  handleOAuthCallback,
  getConnectionStatus,
  disconnectSalesforce,
  discoverSalesforceObjects,
  describeSalesforceObject,
  syncSalesforceMetadata,
} from '../services/salesforceService.js';
import { successResponse, errorResponse } from '../utils/responseHelper.js';
import { HTTP_STATUS } from '../utils/constants.js';
import { logger } from '../utils/logger.js';
import { config } from '../config/env.js';

function resolveWorkspaceId(req) {
  return (
    req.workspaceId ||
    req.headers['x-workspace-id'] ||
    req.query.workspaceId ||
    req.body?.workspaceId ||
    'ws-primary-default'
  );
}

function resolveUserId(req) {
  return req.userId || req.user?.id || 'usr-default-admin';
}

/**
 * GET /api/integrations/salesforce/connect
 * Generates the Salesforce OAuth authorization URL with CSRF state token.
 */
export async function initiateConnect(req, res) {
  try {
    const workspaceId = resolveWorkspaceId(req);
    const userId = resolveUserId(req);
    const environment = req.query.environment === 'sandbox' ? 'sandbox' : 'production';

    const authData = getAuthorizationUrl({
      workspaceId,
      userId,
      environment,
    });

    return successResponse(res, {
      message: 'Salesforce authorization URL generated',
      data: authData,
    });
  } catch (err) {
    logger.error(`Error initiating Salesforce connection: ${err.message}`);
    return errorResponse(res, {
      statusCode: HTTP_STATUS.BAD_REQUEST,
      message: err.message,
    });
  }
}

/**
 * GET /api/integrations/salesforce/callback
 * Handles OAuth callback from Salesforce.
 */
export async function oauthCallback(req, res) {
  const { code, state, error, error_description } = req.query;

  if (error) {
    logger.warn(`Salesforce OAuth denied or error: ${error} - ${error_description}`);
    const frontendRedirect = `${config.allowedOrigins[0]}/app/destination?sf_error=${encodeURIComponent(error_description || error)}`;
    return res.redirect(frontendRedirect);
  }

  if (!code || !state) {
    return errorResponse(res, {
      statusCode: HTTP_STATUS.BAD_REQUEST,
      message: 'Missing code or state parameter in OAuth callback',
    });
  }

  try {
    const result = await handleOAuthCallback({ code, state });

    // If request accepts JSON (e.g. from tests or API client), return JSON
    if (req.headers.accept?.includes('application/json')) {
      return successResponse(res, {
        message: 'Salesforce connected successfully',
        data: result,
      });
    }

    // Otherwise redirect back to frontend with success query param
    const frontendRedirect = `${config.allowedOrigins[0]}/app/mapping?sf_connected=true&org_id=${result.organizationId}`;
    return res.redirect(frontendRedirect);
  } catch (err) {
    logger.error(`Salesforce OAuth callback error: ${err.message}`);
    if (req.headers.accept?.includes('application/json')) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: err.message,
      });
    }
    const frontendRedirect = `${config.allowedOrigins[0]}/app/mapping?sf_error=${encodeURIComponent(err.message)}`;
    return res.redirect(frontendRedirect);
  }
}

/**
 * GET /api/integrations/salesforce/status
 * Retrieves current Salesforce connection status for the active workspace.
 */
export async function getStatus(req, res) {
  try {
    const workspaceId = resolveWorkspaceId(req);
    const statusData = await getConnectionStatus(workspaceId);

    return successResponse(res, {
      message: 'Salesforce connection status retrieved',
      data: statusData,
    });
  } catch (err) {
    logger.error(`Error retrieving Salesforce status: ${err.message}`);
    return errorResponse(res, {
      statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
      message: err.message,
    });
  }
}

/**
 * POST /api/integrations/salesforce/disconnect
 * Disconnects Salesforce integration and revokes credentials.
 */
export async function disconnect(req, res) {
  try {
    const workspaceId = resolveWorkspaceId(req);
    const result = await disconnectSalesforce(workspaceId);

    return successResponse(res, {
      message: result.message,
      data: { connected: false },
    });
  } catch (err) {
    logger.error(`Error disconnecting Salesforce: ${err.message}`);
    return errorResponse(res, {
      statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
      message: err.message,
    });
  }
}

/**
 * GET /api/integrations/salesforce/objects
 * Discovers and returns available standard and custom Salesforce objects.
 */
export async function getObjects(req, res) {
  try {
    const workspaceId = resolveWorkspaceId(req);
    const result = await discoverSalesforceObjects(workspaceId);

    return successResponse(res, {
      message: `Discovered ${result.totalObjects} Salesforce objects`,
      data: result,
    });
  } catch (err) {
    logger.error(`Error discovering Salesforce objects: ${err.message}`);
    return errorResponse(res, {
      statusCode: HTTP_STATUS.BAD_REQUEST,
      message: err.message,
    });
  }
}

/**
 * GET /api/integrations/salesforce/objects/:objectApiName/fields
 * Retrieves describe metadata for a specific Salesforce object and saves it as a destination schema.
 */
export async function getObjectFields(req, res) {
  try {
    const workspaceId = resolveWorkspaceId(req);
    const { objectApiName } = req.params;

    const result = await describeSalesforceObject(workspaceId, objectApiName);

    return successResponse(res, {
      message: `Described ${result.totalFields} fields for ${result.objectLabel} (${objectApiName})`,
      data: result,
    });
  } catch (err) {
    logger.error(`Error describing Salesforce object fields: ${err.message}`);
    return errorResponse(res, {
      statusCode: HTTP_STATUS.BAD_REQUEST,
      message: err.message,
    });
  }
}

/**
 * POST /api/integrations/salesforce/sync
 * Refreshes metadata and synchronizes newly added, changed, and removed fields.
 */
export async function syncMetadata(req, res) {
  try {
    const workspaceId = resolveWorkspaceId(req);
    const objectApiName = req.body?.objectApiName || req.query?.objectApiName;

    if (!objectApiName) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: 'objectApiName is required to synchronize metadata',
      });
    }

    const result = await syncSalesforceMetadata(workspaceId, objectApiName);

    return successResponse(res, {
      message: `Synchronized metadata for ${result.objectLabel}. Added: ${result.addedCount}, Changed: ${result.changedCount}, Removed: ${result.removedCount}`,
      data: result,
    });
  } catch (err) {
    logger.error(`Error synchronizing Salesforce metadata: ${err.message}`);
    return errorResponse(res, {
      statusCode: HTTP_STATUS.BAD_REQUEST,
      message: err.message,
    });
  }
}

/**
 * GET /api/integrations/salesforce/sync-status
 * Retrieves last synchronization status.
 */
export async function getSyncStatus(req, res) {
  try {
    const workspaceId = resolveWorkspaceId(req);
    const statusData = await getConnectionStatus(workspaceId);

    return successResponse(res, {
      message: 'Salesforce sync status retrieved',
      data: {
        connected: statusData.connected,
        lastSyncedAt: statusData.lastSyncedAt,
        organizationId: statusData.organizationId,
        organizationName: statusData.organizationName,
        status: statusData.status,
      },
    });
  } catch (err) {
    logger.error(`Error getting sync status: ${err.message}`);
    return errorResponse(res, {
      statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
      message: err.message,
    });
  }
}
