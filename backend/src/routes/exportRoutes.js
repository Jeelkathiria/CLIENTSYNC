import { Router } from 'express';
import {
  handleExportPreview,
  handleGenerateExport,
  handleDownloadExport,
  handleListExports,
} from '../controllers/exportController.js';

const router = Router();

// GET /api/exports/:importId/preview
router.get('/:importId/preview', handleExportPreview);

// POST /api/exports/:importId
router.post('/:importId', handleGenerateExport);

// GET /api/exports/:exportId/download
router.get('/:exportId/download', handleDownloadExport);

// GET /api/exports/import/:importId
router.get('/import/:importId', handleListExports);

export default router;
