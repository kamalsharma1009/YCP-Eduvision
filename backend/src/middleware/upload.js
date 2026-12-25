import multer from 'multer';
import { AppError } from './errorHandler.js';

const ALLOWED_ANSWER_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'application/pdf',
]);

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const uploadAnswerSheet = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_ANSWER_MIME_TYPES.has(file.mimetype)) {
      return cb(new AppError('Invalid file type. Only JPG, PNG, and PDF files are allowed.', 400));
    }
    cb(null, true);
  },
});

export const uploadAssignmentFiles = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB per page
    files: 10,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_ANSWER_MIME_TYPES.has(file.mimetype)) {
      return cb(new AppError('Invalid file type. Only PDF, JPG, JPEG, and PNG files are allowed.', 400));
    }
    cb(null, true);
  },
});

export const uploadMarketplaceImage = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
    files: 4,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      return cb(new AppError('Invalid image type. Only JPG, PNG, and WebP are allowed.', 400));
    }
    cb(null, true);
  },
});
