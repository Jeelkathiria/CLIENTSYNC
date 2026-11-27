import { prisma } from '../config/db.js';
import { logger } from '../utils/logger.js';
import crypto from 'crypto';
import { memoryWorkspaces, memoryMembers, checkPrismaStatus } from './store.js';

export async function createWorkspace({ name, ownerId }) {
  const isOnline = await checkPrismaStatus(prisma);

  if (isOnline) {
    try {
      return await prisma.$transaction(async (tx) => {
        const workspace = await tx.workspace.create({
          data: {
            name,
            ownerId,
          },
        });

        await tx.workspaceMember.create({
          data: {
            userId: ownerId,
            workspaceId: workspace.id,
            role: 'OWNER',
          },
        });

        return workspace;
      });
    } catch (err) {
      logger.warn(`Prisma workspace creation error: ${err.message}. Using fallback.`);
    }
  }

  // Fallback
  const workspaceId = crypto.randomUUID();
  const now = new Date();
  const workspace = {
    id: workspaceId,
    name,
    ownerId,
    createdAt: now,
    updatedAt: now,
  };

  memoryWorkspaces.set(workspaceId, workspace);

  const memberId = crypto.randomUUID();
  memoryMembers.set(memberId, {
    id: memberId,
    userId: ownerId,
    workspaceId,
    role: 'OWNER',
    createdAt: now,
    workspace,
  });

  return workspace;
}

export async function getUserWorkspaces(userId) {
  const isOnline = await checkPrismaStatus(prisma);

  if (isOnline) {
    try {
      const memberships = await prisma.workspaceMember.findMany({
        where: { userId },
        include: {
          workspace: {
            include: {
              _count: {
                select: {
                  members: true,
                  imports: true,
                },
              },
            },
          },
        },
      });
      return memberships.map(m => ({
        ...m.workspace,
        role: m.role,
      }));
    } catch (err) {
      logger.warn(`Prisma getUserWorkspaces query error: ${err.message}. Using fallback.`);
    }
  }

  // Fallback
  const results = [];
  for (const member of memoryMembers.values()) {
    if (member.userId === userId) {
      const ws = memoryWorkspaces.get(member.workspaceId);
      if (ws) {
        results.push({
          ...ws,
          role: member.role,
          _count: { members: 1, imports: 0 },
        });
      }
    }
  }
  return results;
}
