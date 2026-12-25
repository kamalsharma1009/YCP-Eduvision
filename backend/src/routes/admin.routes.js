import { Router } from 'express';
import {
  getAdminOverview,
  listUsers,
  updateUser,
  listMarketplaceReports,
  resolveMarketplaceReport,
  listAuditLogs,
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  updateUserSchema,
  resolveReportSchema,
} from '../controllers/admin.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(authenticate);

router.get('/notifications', asyncHandler(listNotifications));
router.patch('/notifications/read-all', asyncHandler(markAllNotificationsRead));
router.patch('/notifications/:id/read', asyncHandler(markNotificationRead));

router.get('/admin/overview', authorize('ADMIN'), asyncHandler(getAdminOverview));
router.get('/admin/users', authorize('ADMIN'), asyncHandler(listUsers));
router.patch('/admin/users/:id', authorize('ADMIN'), validate(updateUserSchema), asyncHandler(updateUser));
router.get('/admin/reports', authorize('ADMIN'), asyncHandler(listMarketplaceReports));
router.patch('/admin/reports/:id', authorize('ADMIN'), validate(resolveReportSchema), asyncHandler(resolveMarketplaceReport));
router.get('/admin/audit-logs', authorize('ADMIN'), asyncHandler(listAuditLogs));

export default router;
