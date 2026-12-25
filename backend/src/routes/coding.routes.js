import { Router } from 'express';
import {
  listCodingExams,
  getCodingExamDetail,
  createCodingExam,
  runCustom,
  submitCode,
  listCodeSubmissions,
  createCodingExamSchema,
  runCodeSchema,
  submitCodeSchema,
} from '../controllers/coding.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { codeExecutionLimiter } from '../middleware/rateLimiter.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(authenticate);

router.get('/exams', asyncHandler(listCodingExams));
router.get('/exams/:id', asyncHandler(getCodingExamDetail));
router.post('/exams', authorize('TEACHER', 'ADMIN'), validate(createCodingExamSchema), asyncHandler(createCodingExam));

router.post('/run', codeExecutionLimiter, validate(runCodeSchema), asyncHandler(runCustom));
router.post('/submit', authorize('STUDENT'), codeExecutionLimiter, validate(submitCodeSchema), asyncHandler(submitCode));
router.get('/submissions', asyncHandler(listCodeSubmissions));

export default router;
