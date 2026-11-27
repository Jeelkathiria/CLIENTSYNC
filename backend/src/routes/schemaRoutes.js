import { Router } from 'express';
import {
  handleListSchemas,
  handleGetSchema,
  handleCreateSchema,
  handleUpdateSchema,
  handleDeleteSchema,
  handleAutoSuggest,
  handleValidateMapping,
  handleListTemplates,
  handleMatchTemplate,
  handleSaveTemplate,
  handleDeleteTemplate,
  handleSaveMappingConfig,
} from '../controllers/schemaController.js';

const router = Router();

// Destination Schemas
router.get('/destination', handleListSchemas);
router.get('/destination/:id', handleGetSchema);
router.post('/destination', handleCreateSchema);
router.put('/destination/:id', handleUpdateSchema);
router.delete('/destination/:id', handleDeleteSchema);

// Auto-Suggest & Validation
router.post('/map-suggest', handleAutoSuggest);
router.post('/validate-mapping', handleValidateMapping);

// Templates
router.get('/templates', handleListTemplates);
router.post('/templates/match', handleMatchTemplate);
router.post('/templates', handleSaveTemplate);
router.delete('/templates/:id', handleDeleteTemplate);

// Mapping Configurations
router.post('/mapping-configs', handleSaveMappingConfig);

export default router;
