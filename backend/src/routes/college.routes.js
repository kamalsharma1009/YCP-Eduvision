import { Router } from 'express';
import {
  getStudentDashboard,
  getTeacherDashboard,
  listDepartments,
  createDepartment,
  listCourses,
  createCourse,
  listSubjects,
  createSubject,
  listSubjectEnrollments,
  updateEnrollment,
  listClasses,
  createClass,
  deleteClass,
  getAcademicRecords,
  listAnnouncements,
  createAnnouncement,
  deleteAnnouncement,
  createDepartmentSchema,
  createCourseSchema,
  createSubjectSchema,
  createClassSchema,
  updateEnrollmentSchema,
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
router.post('/courses', authorize('ADMIN'), validate(createCourseSchema), asyncHandler(createCourse));

router.get('/subjects', asyncHandler(listSubjects));
router.post('/subjects', authorize('TEACHER', 'ADMIN'), validate(createSubjectSchema), asyncHandler(createSubject));
router.get('/subjects/:id/enrollments', authorize('TEACHER', 'ADMIN'), asyncHandler(listSubjectEnrollments));
router.patch('/enrollments/:id', authorize('TEACHER', 'ADMIN'), validate(updateEnrollmentSchema), asyncHandler(updateEnrollment));

router.get('/classes', asyncHandler(listClasses));
router.post('/classes', authorize('TEACHER', 'ADMIN'), validate(createClassSchema), asyncHandler(createClass));
router.delete('/classes/:id', authorize('TEACHER', 'ADMIN'), asyncHandler(deleteClass));

router.get('/announcements', asyncHandler(listAnnouncements));
router.post('/announcements', authorize('TEACHER', 'ADMIN'), validate(createAnnouncementSchema), asyncHandler(createAnnouncement));
router.delete('/announcements/:id', authorize('TEACHER', 'ADMIN'), asyncHandler(deleteAnnouncement));

export default router;
