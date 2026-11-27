import { createNewWorkspace, listUserWorkspaces } from '../services/workspaceService.js';
import { successResponse } from '../utils/responseHelper.js';
import { HTTP_STATUS } from '../utils/constants.js';

export async function handleCreateWorkspace(req, res, next) {
  try {
    const { name } = req.body;
    const workspace = await createNewWorkspace({ name, userId: req.userId });

    return successResponse(res, {
      statusCode: HTTP_STATUS.CREATED,
      message: 'Workspace created successfully',
      data: workspace,
    });
  } catch (error) {
    next(error);
  }
}

export async function handleListWorkspaces(req, res, next) {
  try {
    const workspaces = await listUserWorkspaces(req.userId);

    return successResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'User workspaces retrieved successfully',
      data: { workspaces },
    });
  } catch (error) {
    next(error);
  }
}
