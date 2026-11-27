import { register, login } from '../services/authService.js';
import { successResponse, errorResponse } from '../utils/responseHelper.js';
import { HTTP_STATUS } from '../utils/constants.js';

export async function handleRegister(req, res, next) {
  try {
    const { name, email, password, workspaceName } = req.body;
    const result = await register({ name, email, password, workspaceName });

    return successResponse(res, {
      statusCode: HTTP_STATUS.CREATED,
      message: 'User registered successfully and default workspace created',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function handleLogin(req, res, next) {
  try {
    const { email, password } = req.body;
    const result = await login({ email, password });

    return successResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Login successful',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function handleGetMe(req, res, next) {
  try {
    return successResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Current user profile retrieved successfully',
      data: {
        user: req.user,
        activeWorkspaceId: req.workspaceId,
      },
    });
  } catch (error) {
    next(error);
  }
}
