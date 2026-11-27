import { Router } from 'express';
import { handleHealth } from '../controllers/healthController.js';

const router = Router();

// GET /api/health
router.get('/health', handleHealth);

export default router;
