import { Router } from 'express';
import {
  handleExecutePreview,
  handleSaveTransformation,
  handleGetTransformation,
} from '../controllers/transformationController.js';

const router = Router();

// POST /api/transformations/preview
router.post('/preview', handleExecutePreview);

// POST /api/transformations/save
router.post('/save', handleSaveTransformation);

// GET /api/transformations/:importId
router.get('/:importId', handleGetTransformation);

export default router;
