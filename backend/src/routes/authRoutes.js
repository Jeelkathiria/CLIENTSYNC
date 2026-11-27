import { Router } from 'express';
import { handleRegister, handleLogin, handleGetMe } from '../controllers/authController.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { registerSchema, loginSchema } from '../validators/authValidator.js';

const router = Router();

// POST /api/auth/register
router.post('/register', validateRequest(registerSchema), handleRegister);

// POST /api/auth/login
router.post('/login', validateRequest(loginSchema), handleLogin);

// GET /api/auth/me (Protected by JWT)
router.get('/me', authenticateToken, handleGetMe);

export default router;
