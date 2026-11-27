import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import authRoutes from './authRoutes.js';
import workspaceRoutes from './workspaceRoutes.js';
import importRoutes from './importRoutes.js';
import schemaRoutes from './schemaRoutes.js';
import transformationRoutes from './transformationRoutes.js';
import validationRoutes from './validationRoutes.js';
import exportRoutes from './exportRoutes.js';
import salesforceRoutes from './salesforceRoutes.js';

const router = Router();

// Mount API Sub-routers
router.use('/', healthRoutes);
router.use('/auth', authRoutes);
router.use('/workspaces', workspaceRoutes);
router.use('/imports', importRoutes);
router.use('/schemas', schemaRoutes);
router.use('/transformations', transformationRoutes);
router.use('/validation', validationRoutes);
router.use('/exports', exportRoutes);
router.use('/integrations/salesforce', salesforceRoutes);

// Root API info endpoint
router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'ClientSync API v1.0.0',
    endpoints: {
      health: 'GET /api/health',
      auth: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        profile: 'GET /api/auth/me',
      },
      workspaces: {
        list: 'GET /api/workspaces',
        create: 'POST /api/workspaces',
      },
      imports: {
        checkDuplicate: 'POST /api/imports/check-duplicate',
        save: 'POST /api/imports',
      },
      schemas: {
        list: 'GET /api/schemas/destination',
        suggest: 'POST /api/schemas/map-suggest',
        validate: 'POST /api/schemas/validate-mapping',
        templates: 'GET /api/schemas/templates',
      },
    },
  });
});

export default router;
