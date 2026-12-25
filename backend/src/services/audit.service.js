import { prisma } from '../config/prisma.js';
import { logger } from '../config/logger.js';

export async function logAudit({ actorId = null, action, entityType, entityId = null, metadata = null, ipAddress = null }) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId,
        action,
        entityType,
        entityId,
        metadata,
        ipAddress,
      },
    });
  } catch (err) {
    logger.warn('Failed to write audit log', { error: err.message, action, entityType });
  }
}
