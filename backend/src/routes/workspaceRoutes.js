import { Router } from 'express';
import { handleCreateWorkspace, handleListWorkspaces } from '../controllers/workspaceController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { createWorkspaceSchema } from '../validators/workspaceValidator.js';

const router = Router();

// All workspace routes require JWT authentication
router.use(authenticateToken);

// GET /api/workspaces
router.get('/', handleListWorkspaces);

// POST /api/workspaces
router.post('/', validateRequest(createWorkspaceSchema), handleCreateWorkspace);

export default router;
