import { Router } from 'express';
import {
  handleRunValidation,
  handleGetValidation,
  handleGetValidationRecords,
  handleGetRecordDetail,
  handleDownloadValidationReport,
} from '../controllers/validationController.js';

const router = Router();

// POST /api/validation/:importId/run
router.post('/:importId/run', handleRunValidation);

// GET /api/validation/:importId
router.get('/:importId', handleGetValidation);

// GET /api/validation/:importId/records
router.get('/:importId/records', handleGetValidationRecords);

// GET /api/validation/:importId/records/:recordId
router.get('/:importId/records/:recordId', handleGetRecordDetail);

// GET /api/validation/:importId/report
router.get('/:importId/report', handleDownloadValidationReport);

export default router;
