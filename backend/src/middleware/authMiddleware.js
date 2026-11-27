import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { HTTP_STATUS } from '../utils/constants.js';
import { errorResponse } from '../utils/responseHelper.js';
import { findUserById } from '../repositories/userRepository.js';

export async function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers['authorization'];
    if (!authHeader) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        message: 'Authentication token required',
        errors: ['Authorization header is missing or empty'],
      });
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        message: 'Invalid authorization format',
        errors: ['Authorization header must be Bearer <token>'],
      });
    }

    const token = parts[1];
    let decoded;
    try {
      decoded = jwt.verify(token, config.jwtSecret);
    } catch (jwtErr) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        message: 'Invalid or expired token',
        errors: [jwtErr.message],
      });
    }

    // Look up user from database or token payload
    const user = await findUserById(decoded.userId);
    if (!user) {
      return errorResponse(res, {
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        message: 'User account not found',
        errors: ['User associated with this token does not exist'],
      });
    }

    // Attach user (without password hash) and active workspace to request
    const { passwordHash, ...safeUser } = user;
    req.user = safeUser;
    req.userId = user.id;

    // Optional workspace context header (X-Workspace-Id) or fallback to first workspace
    const requestedWorkspaceId = req.headers['x-workspace-id'];
    if (requestedWorkspaceId) {
      const isMember = user.workspaceMembers?.some(m => m.workspaceId === requestedWorkspaceId);
      if (isMember) {
        req.workspaceId = requestedWorkspaceId;
      }
    }

    if (!req.workspaceId && user.workspaceMembers?.length > 0) {
      req.workspaceId = user.workspaceMembers[0].workspaceId;
    }

    next();
  } catch (error) {
    next(error);
  }
}
