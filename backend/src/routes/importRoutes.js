import { Router } from 'express';
import {
  handleCheckDuplicate,
  handleSaveImport,
  handleGetImports,
  handleGetImportById,
  handleDeleteImport,
  handleDeleteAllImports,
} from '../controllers/importController.js';

const router = Router();

// GET /api/imports - List imports (scoped by workspaceId query param)
router.get('/', handleGetImports);

// GET /api/imports/:id - Retrieve single import
router.get('/:id', handleGetImportById);

// POST /api/imports/check-duplicate
router.post('/check-duplicate', handleCheckDuplicate);

// POST /api/imports - Register new import
router.post('/', handleSaveImport);

// DELETE /api/imports/:id - Delete import from database & memory
router.delete('/:id', handleDeleteImport);

// DELETE /api/imports - Delete all imports for workspace
router.delete('/', handleDeleteAllImports);

export default router;
