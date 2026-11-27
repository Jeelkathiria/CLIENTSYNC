// Shared resilient in-memory storage for local development & testing when PostgreSQL daemon is offline
export const memoryUsers = new Map();
export const memoryWorkspaces = new Map();
export const memoryMembers = new Map();

let isPrismaOnline = null;
let lastCheckTime = 0;
const CHECK_INTERVAL_MS = 30000; // Cache connection status for 30s to avoid repeated socket timeouts

export async function checkPrismaStatus(prisma) {
  const now = Date.now();
  if (isPrismaOnline !== null && now - lastCheckTime < CHECK_INTERVAL_MS) {
    return isPrismaOnline;
  }

  try {
    // Attempt ping with 2-second timeout
    await Promise.race([
      prisma.$queryRaw`SELECT 1`,
      new Promise((_, reject) => setTimeout(() => reject(new Error('DB Timeout')), 2000)),
    ]);
    isPrismaOnline = true;
  } catch (err) {
    isPrismaOnline = false;
  }

  lastCheckTime = now;
  return isPrismaOnline;
}

export function resetPrismaCache() {
  isPrismaOnline = null;
  lastCheckTime = 0;
}
