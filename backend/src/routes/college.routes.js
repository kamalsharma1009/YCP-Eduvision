import { Router } from 'express';
import {
  getStudentDashboard,
  getTeacherDashboard,
  listDepartments,
  createDepartment,
  listCourses,
  listSubjects,
  createSubject,
  listClasses,
  createClass,
  getAcademicRecords,
  listAnnouncements,
  createAnnouncement,
  deleteAnnouncement,
  createDepartmentSchema,
  createSubjectSchema,
  createClassSchema,
  createAnnouncementSchema,
} from '../controllers/college.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(authenticate);

router.get('/dashboard/student', authorize('STUDENT'), asyncHandler(getStudentDashboard));
router.get('/dashboard/teacher', authorize('TEACHER', 'ADMIN'), asyncHandler(getTeacherDashboard));
router.get('/academic-records', authorize('STUDENT'), asyncHandler(getAcademicRecords));

router.get('/departments', asyncHandler(listDepartments));
router.post('/departments', authorize('ADMIN'), validate(createDepartmentSchema), asyncHandler(createDepartment));

router.get('/courses', asyncHandler(listCourses));

router.get('/subjects', asyncHandler(listSubjects));
router.post('/subjects', authorize('TEACHER', 'ADMIN'), validate(createSubjectSchema), asyncHandler(createSubject));

router.get('/classes', asyncHandler(listClasses));
router.post('/classes', authorize('TEACHER', 'ADMIN'), validate(createClassSchema), asyncHandler(createClass));

router.get('/announcements', asyncHandler(listAnnouncements));
router.post('/announcements', authorize('TEACHER', 'ADMIN'), validate(createAnnouncementSchema), asyncHandler(createAnnouncement));
router.delete('/announcements/:id', authorize('TEACHER', 'ADMIN'), asyncHandler(deleteAnnouncement));

export default router;
