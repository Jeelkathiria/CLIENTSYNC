import { prisma } from '../config/db.js';
import { logger } from '../utils/logger.js';
import crypto from 'crypto';
import { memoryUsers, memoryWorkspaces, memoryMembers, checkPrismaStatus } from './store.js';

export async function findUserByEmail(email) {
  const normalizedEmail = email.toLowerCase().trim();
  const isOnline = await checkPrismaStatus(prisma);

  if (isOnline) {
    try {
      return await prisma.user.findUnique({
        where: { email: normalizedEmail },
        include: {
          workspaceMembers: {
            include: { workspace: true },
          },
        },
      });
    } catch (err) {
      logger.warn(`Prisma findUserByEmail query error: ${err.message}. Checking fallback.`);
    }
  }

  // Fallback
  for (const user of memoryUsers.values()) {
    if (user.email.toLowerCase() === normalizedEmail) {
      return user;
    }
  }
  return null;
}

export async function findUserById(id) {
  const isOnline = await checkPrismaStatus(prisma);

  if (isOnline) {
    try {
      return await prisma.user.findUnique({
        where: { id },
        include: {
          workspaceMembers: {
            include: { workspace: true },
          },
        },
      });
    } catch (err) {
      logger.warn(`Prisma findUserById query error: ${err.message}. Checking fallback.`);
    }
  }

  return memoryUsers.get(id) || null;
}

export async function createUserWithInitialWorkspace({ name, email, passwordHash, workspaceName }) {
  const normalizedEmail = email.toLowerCase().trim();
  const effectiveWorkspaceName = workspaceName || `${name.trim()}'s Workspace`;
  const isOnline = await checkPrismaStatus(prisma);

  if (isOnline) {
    try {
      return await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            name,
            email: normalizedEmail,
            passwordHash,
          },
        });

        const workspace = await tx.workspace.create({
          data: {
            name: effectiveWorkspaceName,
            ownerId: user.id,
          },
        });

        const member = await tx.workspaceMember.create({
          data: {
            userId: user.id,
            workspaceId: workspace.id,
            role: 'OWNER',
          },
        });

        return {
          ...user,
          workspaces: [workspace],
          workspaceMembers: [{ ...member, workspace }],
        };
      });
    } catch (err) {
      logger.warn(`Prisma transaction error: ${err.message}. Storing in resilient store.`);
    }
  }

  // Fallback store
  const userId = crypto.randomUUID();
  const workspaceId = crypto.randomUUID();
  const memberId = crypto.randomUUID();
  const now = new Date();

  const workspace = {
    id: workspaceId,
    name: effectiveWorkspaceName,
    ownerId: userId,
    createdAt: now,
    updatedAt: now,
  };

  const member = {
    id: memberId,
    userId,
    workspaceId,
    role: 'OWNER',
    createdAt: now,
    workspace,
  };

  const user = {
    id: userId,
    name,
    email: normalizedEmail,
    passwordHash,
    createdAt: now,
    updatedAt: now,
    workspaces: [workspace],
    workspaceMembers: [member],
  };

  // Populate shared memory stores
  memoryUsers.set(userId, user);
  memoryWorkspaces.set(workspaceId, workspace);
  memoryMembers.set(memberId, member);

  return user;
}
