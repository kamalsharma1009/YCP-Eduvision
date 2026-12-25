import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { AppError } from '../middleware/errorHandler.js';
import { logAudit } from '../services/audit.service.js';
import { createNotification } from '../services/notification.service.js';
import { sanitizeText } from '../utils/sanitize.js';

export const updateUserSchema = z.object({
  role: z.enum(['STUDENT', 'TEACHER', 'ADMIN']).optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'PENDING']).optional(),
});

export const resolveReportSchema = z.object({
  status: z.enum(['REVIEWED', 'DISMISSED', 'ACTION_TAKEN']),
  removeListing: z.boolean().default(false),
  adminNotes: z.string().max(1000).optional(),
});

export async function getAdminOverview(_req, res) {
  const [
    totalUsers,
    studentsCount,
    teachersCount,
    departmentsCount,
    coursesCount,
    assessmentsCount,
    codingExamsCount,
    activeListingsCount,
    openReportsCount,
    recentLogs,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: 'STUDENT' } }),
    prisma.user.count({ where: { role: 'TEACHER' } }),
    prisma.department.count(),
    prisma.course.count(),
    prisma.assessment.count(),
    prisma.codingExam.count(),
    prisma.marketplaceListing.count({ where: { status: 'ACTIVE' } }),
    prisma.marketplaceReport.count({ where: { status: 'OPEN' } }),
    prisma.auditLog.findMany({
      include: { actor: { select: { fullName: true, role: true } } },
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
  ]);

  res.json({
    stats: {
      totalUsers,
      studentsCount,
      teachersCount,
      departmentsCount,
      coursesCount,
      assessmentsCount,
      codingExamsCount,
      activeListingsCount,
      openReportsCount,
    },
    recentLogs,
  });
}

export async function listUsers(req, res) {
  const { search = '', role = '', status = '', page = 1, limit = 20 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const where = {
    ...(search
      ? {
          OR: [
            { fullName: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
    ...(role && role !== 'ALL' ? { role } : {}),
    ...(status && status !== 'ALL' ? { status } : {}),
  };

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        status: true,
        createdAt: true,
        studentProfile: { select: { rollNumber: true, department: { select: { code: true } } } },
        teacherProfile: { select: { employeeId: true, department: { select: { code: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: Number(limit),
    }),
    prisma.user.count({ where }),
  ]);

  res.json({
    users,
    pagination: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
  });
}

export async function updateUser(req, res) {
  const { id } = req.params;
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) throw new AppError('User not found', 404);

  const user = await prisma.user.update({
    where: { id },
    data: {
      ...(req.body.role ? { role: req.body.role } : {}),
      ...(req.body.status ? { status: req.body.status } : {}),
    },
    select: { id: true, email: true, fullName: true, role: true, status: true },
  });

  await logAudit({
    actorId: req.user.id,
    action: 'USER_UPDATED_BY_ADMIN',
    entityType: 'User',
    entityId: id,
    metadata: req.body,
    ipAddress: req.ip,
  });

  res.json({ user });
}

export async function listMarketplaceReports(_req, res) {
  const reports = await prisma.marketplaceReport.findMany({
    include: {
      listing: {
        include: {
          seller: { select: { id: true, fullName: true, email: true } },
          category: true,
        },
      },
      reporter: { select: { id: true, fullName: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ reports });
}

export async function resolveMarketplaceReport(req, res) {
  const { id } = req.params;
  const { status, removeListing, adminNotes } = req.body;

  const report = await prisma.marketplaceReport.findUnique({
    where: { id },
    include: { listing: { select: { sellerId: true, title: true } } },
  });
  if (!report) throw new AppError('Report not found', 404);

  const updated = await prisma.marketplaceReport.update({
    where: { id },
    data: {
      status,
      adminNotes: adminNotes ? sanitizeText(adminNotes) : null,
    },
  });

  if (removeListing) {
    await prisma.marketplaceListing.update({
      where: { id: report.listingId },
      data: { status: 'REMOVED' },
    });

    if (report.listing?.sellerId) {
      await createNotification({
        userId: report.listing.sellerId,
        title: 'Marketplace Listing Removed',
        message: `Your listing "${report.listing.title}" was removed following moderation review.`,
        type: 'WARNING',
        link: '/marketplace',
      });
    }
  }

  await logAudit({
    actorId: req.user.id,
    action: 'MARKETPLACE_REPORT_RESOLVED',
    entityType: 'MarketplaceReport',
    entityId: id,
    metadata: { status, removeListing },
    ipAddress: req.ip,
  });

  res.json({ report: updated });
}

export async function listAuditLogs(req, res) {
  const { page = 1, limit = 30 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      include: { actor: { select: { fullName: true, email: true, role: true } } },
      orderBy: { createdAt: 'desc' },
      skip,
      take: Number(limit),
    }),
    prisma.auditLog.count(),
  ]);

  res.json({
    logs,
    pagination: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
  });
}

export async function listNotifications(req, res) {
  const notifications = await prisma.notification.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' },
    take: 30,
  });
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  res.json({ notifications, unreadCount });
}

export async function markNotificationRead(req, res) {
  const { id } = req.params;
  await prisma.notification.updateMany({
    where: { id, userId: req.user.id },
    data: { isRead: true },
  });
  res.json({ ok: true });
}

export async function markAllNotificationsRead(req, res) {
  await prisma.notification.updateMany({
    where: { userId: req.user.id, isRead: false },
    data: { isRead: true },
  });
  res.json({ ok: true });
}
