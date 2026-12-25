import crypto from 'node:crypto';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { AppError } from '../middleware/errorHandler.js';
import { uploadFile } from '../services/storage.service.js';
import { processAssignmentDocument, analyzeAssignmentContent } from '../services/assignmentAi.service.js';
import { createNotification, notifyMany } from '../services/notification.service.js';
import { logAudit } from '../services/audit.service.js';
import { sanitizeText } from '../utils/sanitize.js';

export const createAssignmentSchema = z.object({
  title: z.string().min(3).max(180),
  description: z.string().max(1500).optional().nullable(),
  instructions: z.string().min(10).max(6000),
  subjectId: z.string().min(1),
  targetClassIds: z.array(z.string()).default([]),
  maxMarks: z.coerce.number().int().min(1).max(500),
  dueDate: z.string().datetime(),
  allowLateSubmission: z.boolean().default(true),
  submissionFormat: z.string().max(200).default('Handwritten scan (PDF, JPG, PNG)'),
  expectedOutcomes: z.array(z.string()).default([]),
  status: z.enum(['DRAFT', 'PUBLISHED']).default('PUBLISHED'),
  rubricCriteria: z
    .array(
      z.object({
        criterion: z.string().min(2).max(200),
        maxPoints: z.coerce.number().int().min(1),
        description: z.string().max(500).optional().nullable(),
      })
    )
    .default([]),
});

export const updateAssignmentSchema = createAssignmentSchema.partial().extend({
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).optional(),
});

export const teacherEvaluateSchema = z.object({
  awardedMarks: z.coerce.number().min(0).max(500),
  criterionScores: z.array(z.any()).optional().nullable(),
  feedback: z.string().max(4000).optional().nullable(),
  privateNotes: z.string().max(2000).optional().nullable(),
  aiAction: z.enum(['ACCEPTED', 'MODIFIED', 'IGNORED']).default('MODIFIED'),
  decision: z.enum(['EVALUATED', 'RESUBMISSION_REQUESTED', 'REJECTED']).default('EVALUATED'),
  isPublished: z.boolean().default(false),
});

async function notifyEnrolledStudents(assignment) {
  const enrollments = await prisma.enrollment.findMany({
    where: { subjectId: assignment.subjectId },
    select: { studentProfile: { select: { userId: true } } },
  });
  const userIds = [...new Set(enrollments.map((e) => e.studentProfile.userId))];
  await notifyMany(userIds, {
    title: `New Assignment: ${assignment.title}`,
    message: `Due ${new Date(assignment.dueDate).toLocaleDateString()} • Max Marks: ${assignment.maxMarks}`,
    type: 'INFO',
    link: `/assignments/${assignment.id}`,
  });
}

export async function listAssignments(req, res) {
  const { subjectId = '', status = '', search = '', page = 1, limit = 20 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const where = {
    ...(subjectId ? { subjectId } : {}),
    ...(search
      ? {
          OR: [
            { title: { contains: search, mode: 'insensitive' } },
            { instructions: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  if (req.user.role === 'STUDENT') {
    where.status = 'PUBLISHED';
  } else if (req.user.role === 'TEACHER' && req.user.teacherProfile) {
    where.teacherProfileId = req.user.teacherProfile.id;
    if (status && status !== 'ALL') where.status = status;
  } else if (status && status !== 'ALL') {
    where.status = status;
  }

  const [assignments, total] = await Promise.all([
    prisma.assignment.findMany({
      where,
      include: {
        subject: true,
        teacherProfile: { include: { user: { select: { fullName: true, avatarUrl: true } } } },
        rubricCriteria: true,
        attachments: true,
        _count: { select: { submissions: true } },
        ...(req.user.role === 'STUDENT'
          ? {
              submissions: {
                where: { studentId: req.user.id },
                orderBy: { attemptNumber: 'desc' },
                take: 1,
                include: {
                  teacherEvaluation: {
                    select: {
                      awardedMarks: true,
                      feedback: true,
                      isPublished: true,
                      reviewedAt: true,
                    },
                  },
                },
              },
            }
          : {}),
      },
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
      skip,
      take: Number(limit),
    }),
    prisma.assignment.count({ where }),
  ]);

  res.json({
    assignments,
    pagination: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
  });
}

export async function getAssignmentDetail(req, res) {
  const { id } = req.params;
  const isStudent = req.user.role === 'STUDENT';

  const assignment = await prisma.assignment.findUnique({
    where: { id },
    include: {
      subject: true,
      teacherProfile: { include: { user: { select: { fullName: true, email: true } } } },
      rubricCriteria: true,
      attachments: true,
      ...(isStudent
        ? {
            submissions: {
              where: { studentId: req.user.id },
              orderBy: { attemptNumber: 'desc' },
              include: {
                files: { orderBy: { pageNumber: 'asc' } },
                handwritingVerification: true,
                ocrResult: true,
                teacherEvaluation: {
                  select: {
                    id: true,
                    awardedMarks: true,
                    criterionScores: true,
                    feedback: true,
                    decision: true,
                    isPublished: true,
                    reviewedAt: true,
                    reviewer: { select: { fullName: true } },
                  },
                },
              },
            },
          }
        : {
            submissions: {
              orderBy: { submittedAt: 'desc' },
              include: {
                student: { select: { id: true, fullName: true, email: true } },
                files: { orderBy: { pageNumber: 'asc' } },
                handwritingVerification: true,
                ocrResult: true,
                aiSuggestion: true,
                teacherEvaluation: true,
              },
            },
          }),
    },
  });

  if (!assignment) throw new AppError('Assignment not found', 404);
  if (isStudent && assignment.status !== 'PUBLISHED') {
    throw new AppError('This assignment is not published', 403);
  }
  if (req.user.role === 'TEACHER' && assignment.teacherProfileId !== req.user.teacherProfile?.id) {
    throw new AppError('Forbidden: you can only manage your own assignments', 403);
  }

  res.json({ assignment });
}

export async function createAssignment(req, res) {
  const teacherProfile = req.user.teacherProfile;
  if (!teacherProfile) {
    throw new AppError('Teacher profile required to create assignments', 403);
  }

  const assignment = await prisma.assignment.create({
    data: {
      title: sanitizeText(req.body.title),
      description: req.body.description ? sanitizeText(req.body.description) : null,
      instructions: sanitizeText(req.body.instructions),
      subjectId: req.body.subjectId,
      teacherProfileId: teacherProfile.id,
      targetClassIds: req.body.targetClassIds,
      maxMarks: req.body.maxMarks,
      dueDate: new Date(req.body.dueDate),
      allowLateSubmission: req.body.allowLateSubmission,
      submissionFormat: sanitizeText(req.body.submissionFormat),
      expectedOutcomes: req.body.expectedOutcomes.map(sanitizeText),
      status: req.body.status,
      rubricCriteria: {
        create: req.body.rubricCriteria.map((r) => ({
          criterion: sanitizeText(r.criterion),
          maxPoints: r.maxPoints,
          description: r.description ? sanitizeText(r.description) : null,
        })),
      },
    },
    include: {
      subject: true,
      rubricCriteria: true,
      attachments: true,
    },
  });

  if (assignment.status === 'PUBLISHED') {
    await notifyEnrolledStudents(assignment);
  }

  await logAudit({
    actorId: req.user.id,
    action: 'ASSIGNMENT_CREATED',
    entityType: 'Assignment',
    entityId: assignment.id,
    metadata: { status: assignment.status },
    ipAddress: req.ip,
  });

  res.status(201).json({ assignment });
}

export async function updateAssignment(req, res) {
  const { id } = req.params;
  const existing = await prisma.assignment.findUnique({ where: { id } });
  if (!existing) throw new AppError('Assignment not found', 404);
  if (req.user.role === 'TEACHER' && existing.teacherProfileId !== req.user.teacherProfile?.id) {
    throw new AppError('Forbidden: you can only edit your own assignments', 403);
  }

  const data = {};
  if (req.body.title !== undefined) data.title = sanitizeText(req.body.title);
  if (req.body.description !== undefined) data.description = req.body.description ? sanitizeText(req.body.description) : null;
  if (req.body.instructions !== undefined) data.instructions = sanitizeText(req.body.instructions);
  if (req.body.subjectId !== undefined) data.subjectId = req.body.subjectId;
  if (req.body.targetClassIds !== undefined) data.targetClassIds = req.body.targetClassIds;
  if (req.body.maxMarks !== undefined) data.maxMarks = req.body.maxMarks;
  if (req.body.dueDate !== undefined) data.dueDate = new Date(req.body.dueDate);
  if (req.body.allowLateSubmission !== undefined) data.allowLateSubmission = req.body.allowLateSubmission;
  if (req.body.submissionFormat !== undefined) data.submissionFormat = sanitizeText(req.body.submissionFormat);
  if (req.body.expectedOutcomes !== undefined) data.expectedOutcomes = req.body.expectedOutcomes.map(sanitizeText);
  if (req.body.status !== undefined) data.status = req.body.status;

  const updated = await prisma.$transaction(async (tx) => {
    if (req.body.rubricCriteria !== undefined) {
      await tx.assignmentRubricCriterion.deleteMany({ where: { assignmentId: id } });
      await tx.assignmentRubricCriterion.createMany({
        data: req.body.rubricCriteria.map((r) => ({
          assignmentId: id,
          criterion: sanitizeText(r.criterion),
          maxPoints: r.maxPoints,
          description: r.description ? sanitizeText(r.description) : null,
        })),
      });
    }
    return tx.assignment.update({
      where: { id },
      data,
      include: { subject: true, rubricCriteria: true, attachments: true },
    });
  });

  if (existing.status !== 'PUBLISHED' && updated.status === 'PUBLISHED') {
    await notifyEnrolledStudents(updated);
  }

  res.json({ assignment: updated });
}

export async function deleteAssignment(req, res) {
  const { id } = req.params;
  const existing = await prisma.assignment.findUnique({ where: { id } });
  if (!existing) throw new AppError('Assignment not found', 404);
  if (req.user.role === 'TEACHER' && existing.teacherProfileId !== req.user.teacherProfile?.id) {
    throw new AppError('Forbidden: you can only archive/delete your own assignments', 403);
  }

  const subCount = await prisma.assignmentSubmission.count({ where: { assignmentId: id } });
  if (subCount > 0) {
    const archived = await prisma.assignment.update({
      where: { id },
      data: { status: 'ARCHIVED' },
    });
    return res.json({ assignment: archived, message: 'Assignment archived because submissions exist.' });
  }

  await prisma.assignment.delete({ where: { id } });
  res.json({ message: 'Assignment deleted' });
}

export async function submitAssignment(req, res) {
  const { id } = req.params;
  const files = req.files || [];
  if (!files.length) {
    throw new AppError('Please upload at least one PDF, JPG, or PNG file for your assignment.', 400);
  }

  const assignment = await prisma.assignment.findUnique({
    where: { id },
    include: {
      subject: true,
      teacherProfile: { select: { userId: true } },
      rubricCriteria: true,
    },
  });

  if (!assignment || assignment.status !== 'PUBLISHED') {
    throw new AppError('Assignment is not open for submission.', 404);
  }

  const now = new Date();
  const isLate = now > assignment.dueDate;
  if (isLate && !assignment.allowLateSubmission) {
    throw new AppError('Submission deadline has passed and late submissions are disabled.', 400);
  }

  // Duplicate file check within the same upload batch
  const hashes = files.map((f) => crypto.createHash('sha256').update(f.buffer).digest('hex'));
  if (new Set(hashes).size !== hashes.length) {
    throw new AppError('Duplicate pages detected in your upload. Please remove duplicate files.', 400);
  }

  const previousAttempts = await prisma.assignmentSubmission.findMany({
    where: { assignmentId: id, studentId: req.user.id },
    orderBy: { attemptNumber: 'desc' },
    include: { teacherEvaluation: true },
  });

  const latest = previousAttempts[0];
  if (latest?.teacherEvaluation?.isPublished && latest.teacherEvaluation.decision !== 'RESUBMISSION_REQUESTED') {
    throw new AppError('Your assignment has already been graded and published.', 400);
  }

  const attemptNumber = (latest?.attemptNumber || 0) + 1;

  // Upload all pages securely
  const uploadedPages = [];
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    const uploaded = await uploadFile(f, 'assignments');
    uploadedPages.push({
      pageNumber: i + 1,
      fileUrl: uploaded.url,
      fileName: f.originalname,
      mimeType: f.mimetype,
      fileSizeBytes: f.size,
      fileHash: hashes[i],
    });
  }

  // Create initial submission in PROCESSING state
  const submission = await prisma.assignmentSubmission.create({
    data: {
      assignmentId: id,
      studentId: req.user.id,
      status: 'PROCESSING',
      isLate,
      attemptNumber,
      files: { create: uploadedPages },
    },
  });

  // 1. OCR + Handwriting Verification
  const processed = await processAssignmentDocument(files);
  const ocr = processed.ocr;
  const hw = processed.handwriting;

  await prisma.assignmentOCRResult.create({
    data: {
      submissionId: submission.id,
      provider: ocr.provider,
      extractedText: ocr.extracted_text,
      pageTexts: ocr.page_texts || [],
      qualityScore: ocr.quality_score,
      unreadableSections: ocr.unreadable_sections || [],
      status: ocr.status,
      errorMessage: ocr.error_message,
      isDemoMode: Boolean(ocr.is_demo_mode),
    },
  });

  await prisma.handwritingVerification.create({
    data: {
      submissionId: submission.id,
      classification: hw.classification,
      confidence: hw.confidence,
      isEmptyPage: Boolean(hw.is_empty_page),
      isUnreadable: Boolean(hw.is_unreadable),
      hasExtractableText: Boolean(hw.has_extractable_text),
      orientationCorrected: Boolean(hw.orientation_corrected),
      notes: hw.notes,
    },
  });

  let finalStatus = isLate ? 'LATE_SUBMISSION' : 'PENDING_TEACHER_REVIEW';

  if (ocr.status === 'FAILED') {
    finalStatus = 'PROCESSING_FAILED';
  } else if (
    hw.classification === 'UNCERTAIN_NEEDS_TEACHER' ||
    hw.classification === 'EMPTY_OR_UNREADABLE' ||
    hw.classification === 'PRINTED_OR_TYPED'
  ) {
    finalStatus = 'HANDWRITING_REVIEW_REQUIRED';
  }

  // 2. AI Analysis (only when readable text exists)
  if (ocr.extracted_text && ocr.extracted_text.trim().length > 0) {
    const analysis = await analyzeAssignmentContent({
      assignmentTitle: assignment.title,
      instructions: assignment.instructions,
      maxMarks: assignment.maxMarks,
      expectedOutcomes: assignment.expectedOutcomes,
      rubricCriteria: assignment.rubricCriteria,
      extractedText: ocr.extracted_text,
      ocrQualityScore: ocr.quality_score,
      handwritingClassification: hw.classification,
    });

    await prisma.aIEvaluationSuggestion.create({
      data: {
        submissionId: submission.id,
        provider: analysis.provider,
        suggestedMarks: analysis.suggested_marks,
        maxMarks: assignment.maxMarks,
        criterionScores: analysis.criterion_scores || [],
        strengths: analysis.strengths || [],
        weaknesses: analysis.weaknesses || [],
        missingConcepts: analysis.missing_concepts || [],
        feedback: analysis.feedback,
        limitations: analysis.limitations,
        ocrQualityNote: analysis.ocr_quality_note,
        status: analysis.status,
        errorMessage: analysis.error_message,
        isDemoMode: Boolean(analysis.is_demo_mode),
      },
    });

    if (finalStatus === 'PENDING_TEACHER_REVIEW' && analysis.status === 'COMPLETED') {
      finalStatus = 'PENDING_TEACHER_REVIEW';
    }
  }

  const updated = await prisma.assignmentSubmission.update({
    where: { id: submission.id },
    data: { status: finalStatus },
    include: {
      assignment: { include: { subject: true } },
      files: { orderBy: { pageNumber: 'asc' } },
      ocrResult: true,
      handwritingVerification: true,
      aiSuggestion: false,
      teacherEvaluation: true,
    },
  });

  await createNotification({
    userId: req.user.id,
    title: 'Assignment Submitted',
    message: `Your submission for "${assignment.title}" (${files.length} page(s)) is queued for teacher evaluation.`,
    type: 'SUCCESS',
    link: `/assignments/${assignment.id}`,
  });

  if (assignment.teacherProfile?.userId) {
    await createNotification({
      userId: assignment.teacherProfile.userId,
      title: 'New Assignment Submission',
      message: `${req.user.fullName} submitted "${assignment.title}" (${isLate ? 'Late' : 'On time'}).`,
      type: 'INFO',
      link: `/teacher/assignments/review/${submission.id}`,
    });
  }

  res.status(201).json({ submission: updated });
}

export async function listSubmissions(req, res) {
  const { assignmentId = '', status = '', page = 1, limit = 25 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const where = {
    ...(assignmentId ? { assignmentId } : {}),
    ...(status && status !== 'ALL' ? { status } : {}),
  };

  if (req.user.role === 'STUDENT') {
    where.studentId = req.user.id;
  } else if (req.user.role === 'TEACHER' && req.user.teacherProfile) {
    where.assignment = { teacherProfileId: req.user.teacherProfile.id };
  }

  const isStudent = req.user.role === 'STUDENT';

  const [submissions, total] = await Promise.all([
    prisma.assignmentSubmission.findMany({
      where,
      include: {
        student: { select: { id: true, fullName: true, email: true, avatarUrl: true } },
        assignment: { include: { subject: true } },
        files: { orderBy: { pageNumber: 'asc' } },
        handwritingVerification: true,
        ocrResult: true,
        ...(!isStudent ? { aiSuggestion: true } : {}),
        teacherEvaluation: isStudent
          ? {
              select: {
                id: true,
                awardedMarks: true,
                criterionScores: true,
                feedback: true,
                decision: true,
                isPublished: true,
                reviewedAt: true,
              },
            }
          : true,
      },
      orderBy: { submittedAt: 'desc' },
      skip,
      take: Number(limit),
    }),
    prisma.assignmentSubmission.count({ where }),
  ]);

  res.json({
    submissions,
    pagination: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
  });
}

export async function getSubmissionDetail(req, res) {
  const { id } = req.params;
  const isStudent = req.user.role === 'STUDENT';

  const submission = await prisma.assignmentSubmission.findUnique({
    where: { id },
    include: {
      student: { select: { id: true, fullName: true, email: true, avatarUrl: true } },
      assignment: {
        include: {
          subject: true,
          rubricCriteria: true,
          teacherProfile: { include: { user: { select: { fullName: true } } } },
        },
      },
      files: { orderBy: { pageNumber: 'asc' } },
      ocrResult: true,
      handwritingVerification: true,
      ...(!isStudent ? { aiSuggestion: true } : {}),
      teacherEvaluation: isStudent
        ? {
            select: {
              id: true,
              awardedMarks: true,
              criterionScores: true,
              feedback: true,
              decision: true,
              isPublished: true,
              reviewedAt: true,
              reviewer: { select: { fullName: true } },
            },
          }
        : { include: { reviewer: { select: { fullName: true } } } },
    },
  });

  if (!submission) throw new AppError('Submission not found', 404);
  if (isStudent && submission.studentId !== req.user.id) {
    throw new AppError('Forbidden: you cannot access another student\'s submission', 403);
  }
  if (
    req.user.role === 'TEACHER' &&
    submission.assignment.teacherProfileId !== req.user.teacherProfile?.id
  ) {
    throw new AppError('Forbidden: you can only inspect submissions for your own assignments', 403);
  }

  // Never expose unpublished teacher feedback/marks to students
  if (isStudent && submission.teacherEvaluation && !submission.teacherEvaluation.isPublished) {
    submission.teacherEvaluation = null;
  }

  res.json({ submission });
}

export async function evaluateSubmission(req, res) {
  const { id } = req.params;
  const { awardedMarks, criterionScores, feedback, privateNotes, aiAction, decision, isPublished } = req.body;

  const submission = await prisma.assignmentSubmission.findUnique({
    where: { id },
    include: { assignment: true, teacherEvaluation: true },
  });

  if (!submission) throw new AppError('Submission not found', 404);
  if (
    req.user.role === 'TEACHER' &&
    submission.assignment.teacherProfileId !== req.user.teacherProfile?.id
  ) {
    throw new AppError('Forbidden: you can only grade submissions for your own assignments', 403);
  }

  if (awardedMarks > submission.assignment.maxMarks) {
    throw new AppError(`Awarded marks cannot exceed maximum marks (${submission.assignment.maxMarks})`, 400);
  }

  const prevHistory = Array.isArray(submission.teacherEvaluation?.auditHistory)
    ? submission.teacherEvaluation.auditHistory
    : [];

  const historyEntry = {
    reviewerId: req.user.id,
    reviewerName: req.user.fullName,
    awardedMarks,
    aiAction,
    decision,
    isPublished,
    timestamp: new Date().toISOString(),
  };

  let nextStatus = 'TEACHER_REVIEWED';
  if (decision === 'RESUBMISSION_REQUESTED') nextStatus = 'RESUBMISSION_REQUESTED';
  else if (decision === 'REJECTED') nextStatus = 'REJECTED';
  else if (isPublished) nextStatus = 'PUBLISHED_RESULT';

  const [evaluation, updatedSubmission] = await prisma.$transaction([
    prisma.teacherEvaluation.upsert({
      where: { submissionId: id },
      create: {
        submissionId: id,
        reviewerId: req.user.id,
        awardedMarks,
        criterionScores: criterionScores || [],
        feedback: feedback ? sanitizeText(feedback) : null,
        privateNotes: privateNotes ? sanitizeText(privateNotes) : null,
        aiAction,
        decision,
        isPublished: decision === 'RESUBMISSION_REQUESTED' ? false : isPublished,
        auditHistory: [historyEntry],
      },
      update: {
        reviewerId: req.user.id,
        awardedMarks,
        criterionScores: criterionScores || [],
        feedback: feedback ? sanitizeText(feedback) : null,
        privateNotes: privateNotes ? sanitizeText(privateNotes) : null,
        aiAction,
        decision,
        isPublished: decision === 'RESUBMISSION_REQUESTED' ? false : isPublished,
        auditHistory: [...prevHistory, historyEntry],
        reviewedAt: new Date(),
      },
    }),
    prisma.assignmentSubmission.update({
      where: { id },
      data: { status: nextStatus },
      include: {
        student: { select: { id: true, fullName: true, email: true } },
        assignment: { include: { subject: true } },
        files: { orderBy: { pageNumber: 'asc' } },
        ocrResult: true,
        handwritingVerification: true,
        aiSuggestion: true,
        teacherEvaluation: true,
      },
    }),
  ]);

  if (decision === 'RESUBMISSION_REQUESTED') {
    await createNotification({
      userId: submission.studentId,
      title: 'Resubmission Requested',
      message: `Your teacher requested a resubmission for "${submission.assignment.title}".`,
      type: 'WARNING',
      link: `/assignments/${submission.assignmentId}`,
    });
  } else if (isPublished) {
    await createNotification({
      userId: submission.studentId,
      title: 'Assignment Result Published',
      message: `Your assignment "${submission.assignment.title}" has been graded: ${awardedMarks}/${submission.assignment.maxMarks}.`,
      type: 'SUCCESS',
      link: `/assignments/${submission.assignmentId}`,
    });
  }

  await logAudit({
    actorId: req.user.id,
    action: 'ASSIGNMENT_EVALUATED',
    entityType: 'AssignmentSubmission',
    entityId: id,
    metadata: { awardedMarks, aiAction, decision, isPublished },
    ipAddress: req.ip,
  });

  res.json({ evaluation, submission: updatedSubmission });
}
