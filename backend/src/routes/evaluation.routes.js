import { Router } from 'express';
import {
  listAssessments,
  createAssessment,
  submitHandwrittenAnswer,
  listSubmissions,
  getSubmissionDetail,
  reviewSubmission,
  createAssessmentSchema,
  reviewSubmissionSchema,
} from '../controllers/evaluation.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { uploadAnswerSheet } from '../middleware/upload.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(authenticate);

router.get('/assessments', asyncHandler(listAssessments));
router.post('/assessments', authorize('TEACHER', 'ADMIN'), validate(createAssessmentSchema), asyncHandler(createAssessment));

router.post('/submissions', authorize('STUDENT'), uploadAnswerSheet.single('file'), asyncHandler(submitHandwrittenAnswer));
router.get('/submissions', asyncHandler(listSubmissions));
router.get('/submissions/:id', asyncHandler(getSubmissionDetail));
router.post('/submissions/:id/review', authorize('TEACHER', 'ADMIN'), validate(reviewSubmissionSchema), asyncHandler(reviewSubmission));

export default router;
