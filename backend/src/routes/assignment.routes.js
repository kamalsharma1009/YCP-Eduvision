import { Router } from 'express';
import {
  listAssignments,
  getAssignmentDetail,
  createAssignment,
  updateAssignment,
  deleteAssignment,
  submitAssignment,
  listSubmissions,
  getSubmissionDetail,
  evaluateSubmission,
  createAssignmentSchema,
  updateAssignmentSchema,
  teacherEvaluateSchema,
} from '../controllers/assignment.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { uploadAssignmentFiles } from '../middleware/upload.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(authenticate);

// Submissions (place before /:id so routes don't collide)
router.get('/submissions', asyncHandler(listSubmissions));
router.get('/submissions/:id', asyncHandler(getSubmissionDetail));
router.post('/submissions/:id/evaluate', authorize('TEACHER', 'ADMIN'), validate(teacherEvaluateSchema), asyncHandler(evaluateSubmission));

// Assignments
router.get('/', asyncHandler(listAssignments));
router.post('/', authorize('TEACHER', 'ADMIN'), validate(createAssignmentSchema), asyncHandler(createAssignment));
router.get('/:id', asyncHandler(getAssignmentDetail));
router.patch('/:id', authorize('TEACHER', 'ADMIN'), validate(updateAssignmentSchema), asyncHandler(updateAssignment));
router.delete('/:id', authorize('TEACHER', 'ADMIN'), asyncHandler(deleteAssignment));
router.post('/:id/submit', authorize('STUDENT'), uploadAssignmentFiles.array('files', 10), asyncHandler(submitAssignment));

export default router;
