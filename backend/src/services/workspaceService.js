import {
  createWorkspace as createWorkspaceRepo,
  getUserWorkspaces as getUserWorkspacesRepo,
} from '../repositories/workspaceRepository.js';

export async function createNewWorkspace({ name, userId }) {
  return await createWorkspaceRepo({ name, ownerId: userId });
}

export async function listUserWorkspaces(userId) {
  return await getUserWorkspacesRepo(userId);
}
