import { Router } from 'express';
import {
  initiateConnect,
  oauthCallback,
  getStatus,
  disconnect,
  getObjects,
  getObjectFields,
  syncMetadata,
  getSyncStatus,
} from '../controllers/salesforceController.js';

const router = Router();

// OAuth Connection Flow
router.get('/connect', initiateConnect);
router.get('/callback', oauthCallback);
router.get('/status', getStatus);
router.post('/disconnect', disconnect);

// Object Discovery
router.get('/objects', getObjects);

// Field Discovery & Describe
router.get('/objects/:objectApiName/fields', getObjectFields);

// Metadata Synchronization
router.post('/sync', syncMetadata);
router.get('/sync-status', getSyncStatus);

export default router;
