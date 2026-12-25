import { prisma } from '../config/prisma.js';

export async function createNotification({ userId, title, message, type = 'INFO', link = null }) {
  return prisma.notification.create({
    data: {
      userId,
      title,
      message,
      type,
      link,
    },
  });
}

export async function notifyMany(userIds, { title, message, type = 'INFO', link = null }) {
  if (!userIds?.length) return;
  return prisma.notification.createMany({
    data: userIds.map((userId) => ({
      userId,
      title,
      message,
      type,
      link,
    })),
  });
}
