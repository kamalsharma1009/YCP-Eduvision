import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { AppError } from '../middleware/errorHandler.js';
import { uploadFile } from '../services/storage.service.js';
import { runOCR, runAIEvaluation } from '../services/ai.service.js';
import { createNotification } from '../services/notification.service.js';
import { logAudit } from '../services/audit.service.js';
import { sanitizeText } from '../utils/sanitize.js';

export const createAssessmentSchema = z.object({
  title: z.string().min(3).max(160),
  description: z.string().max(1000).optional(),
  subjectId: z.string(),
  dueDate: z.string().datetime().optional().nullable(),
  questions: z
    .array(
      z.object({
        questionNumber: z.coerce.number().int().min(1),
        prompt: z.string().min(5).max(3000),
        maxMarks: z.coerce.number().int().min(1).max(200),
        importantConcepts: z.array(z.string()).default([]),
        referenceAnswer: z.string().min(5).max(5000),
        rubrics: z
          .array(
            z.object({
              criterion: z.string().min(2).max(200),
              maxPoints: z.coerce.number().int().min(1),
              description: z.string().max(500).optional(),
            })
          )
          .default([]),
      })
    )
    .min(1),
});

export const reviewSubmissionSchema = z.object({
  decision: z.enum(['APPROVED', 'MODIFIED', 'REJECTED']),
  finalMarks: z.coerce.number().min(0).max(500),
  comments: z.string().max(2000).optional(),
  isPublished: z.boolean().default(false),
});

export async function listAssessments(req, res) {
  const where = {};
  if (req.user.role === 'TEACHER' && req.user.teacherProfile) {
    where.teacherProfileId = req.user.teacherProfile.id;
  }

  const assessments = await prisma.assessment.findMany({
    where,
    include: {
      subject: true,
      teacherProfile: { include: { user: { select: { fullName: true } } } },
      questions: {
        orderBy: { questionNumber: 'asc' },
        include: {
          rubrics: true,
          ...(req.user.role !== 'STUDENT' ? { referenceAnswer: true } : {}),
        },
      },
      _count: { select: { submissions: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({ assessments });
}

export async function createAssessment(req, res) {
  const teacherProfile = req.user.teacherProfile;
  if (!teacherProfile) {
    throw new AppError('Only teachers with a teacher profile can create assessments', 403);
  }

  const totalMarks = req.body.questions.reduce((acc, q) => acc + q.maxMarks, 0);

  const assessment = await prisma.assessment.create({
    data: {
      title: sanitizeText(req.body.title),
      description: req.body.description ? sanitizeText(req.body.description) : null,
      subjectId: req.body.subjectId,
      teacherProfileId: teacherProfile.id,
      totalMarks,
      dueDate: req.body.dueDate ? new Date(req.body.dueDate) : null,
      questions: {
        create: req.body.questions.map((q) => ({
          questionNumber: q.questionNumber,
          prompt: sanitizeText(q.prompt),
          maxMarks: q.maxMarks,
          importantConcepts: q.importantConcepts.map(sanitizeText),
          referenceAnswer: {
            create: {
              answerText: sanitizeText(q.referenceAnswer),
              keyPoints: q.importantConcepts.map(sanitizeText),
            },
          },
          rubrics: {
            create: q.rubrics.map((r) => ({
              criterion: sanitizeText(r.criterion),
              maxPoints: r.maxPoints,
              description: r.description ? sanitizeText(r.description) : null,
            })),
          },
        })),
      },
    },
    include: {
      subject: true,
      questions: { include: { rubrics: true, referenceAnswer: true } },
    },
  });

  await logAudit({
    actorId: req.user.id,
    action: 'ASSESSMENT_CREATED',
    entityType: 'Assessment',
    entityId: assessment.id,
    ipAddress: req.ip,
  });

  res.status(201).json({ assessment });
}

export async function submitHandwrittenAnswer(req, res) {
  const { assessmentId, questionId } = req.body;
  if (!req.file) {
    throw new AppError('Please upload a JPG, PNG, or PDF answer sheet', 400);
  }

  const question = await prisma.question.findFirst({
    where: { id: questionId, assessmentId },
    include: {
      assessment: { include: { teacherProfile: { select: { userId: true } } } },
      referenceAnswer: true,
      rubrics: true,
    },
  });

  if (!question) {
    throw new AppError('Assessment or question not found', 404);
  }

  // 1. Securely upload file
  const uploaded = await uploadFile(req.file, 'handwritten-answers');

  // 2. Create initial submission record
  const submission = await prisma.answerSubmission.create({
    data: {
      assessmentId,
      questionId,
      studentId: req.user.id,
      fileUrl: uploaded.url,
      fileName: req.file.originalname,
      mimeType: req.file.mimetype,
      fileSizeBytes: req.file.size,
      status: 'OCR_PROCESSING',
    },
  });

  // 3. Run OCR
  const ocr = await runOCR({
    fileBuffer: req.file.buffer,
    mimeType: req.file.mimetype,
    fileName: uploaded.fileName,
  });

  await prisma.oCRResult.create({
    data: {
      submissionId: submission.id,
      provider: ocr.provider,
      extractedText: ocr.extractedText,
      confidence: ocr.confidence,
      status: ocr.status,
      errorMessage: ocr.errorMessage,
      isDemoMode: ocr.isDemoMode,
    },
  });

  if (ocr.status === 'FAILED' || !ocr.extractedText) {
    const failedSub = await prisma.answerSubmission.update({
      where: { id: submission.id },
      data: { status: 'OCR_FAILED', isDemoMode: ocr.isDemoMode },
      include: { ocrResult: true, aiEvaluation: true, teacherReview: true },
    });
    return res.status(201).json({ submission: failedSub });
  }

  // 4. Run AI Evaluation against reference answer and rubric
  await prisma.answerSubmission.update({
    where: { id: submission.id },
    data: { status: 'AI_EVALUATING' },
  });

  const aiEval = await runAIEvaluation({
    questionPrompt: question.prompt,
    maxMarks: question.maxMarks,
    referenceAnswer: question.referenceAnswer?.answerText || '',
    importantConcepts: question.importantConcepts,
    rubrics: question.rubrics,
    extractedText: ocr.extractedText,
  });

  await prisma.aIEvaluation.create({
    data: {
      submissionId: submission.id,
      provider: aiEval.provider,
      suggestedMarks: aiEval.suggestedMarks,
      maxMarks: aiEval.maxMarks,
      conceptCoverage: aiEval.conceptCoverage,
      coveredConcepts: aiEval.coveredConcepts,
      missingConcepts: aiEval.missingConcepts,
      factualMistakes: aiEval.factualMistakes,
      relevanceScore: aiEval.relevanceScore,
      strengths: aiEval.strengths,
      feedback: aiEval.feedback,
      status: aiEval.status,
      errorMessage: aiEval.errorMessage,
      isDemoMode: aiEval.isDemoMode,
    },
  });

  const updated = await prisma.answerSubmission.update({
    where: { id: submission.id },
    data: {
      status: aiEval.status === 'FAILED' ? 'AI_FAILED' : 'AI_COMPLETED',
      isDemoMode: ocr.isDemoMode || aiEval.isDemoMode,
    },
    include: {
      assessment: { include: { subject: true } },
      question: true,
      ocrResult: true,
      aiEvaluation: true,
      teacherReview: true,
    },
  });

  if (question.assessment?.teacherProfile?.userId) {
    await createNotification({
      userId: question.assessment.teacherProfile.userId,
      title: 'New Answer Sheet Pending Review',
      message: `${req.user.fullName} submitted "${question.assessment.title}" (Q${question.questionNumber}).`,
      type: 'INFO',
      link: '/teacher/reviews',
    });
  }

  res.status(201).json({ submission: updated });
}

export async function listSubmissions(req, res) {
  const { status, assessmentId } = req.query;
  const where = {};

  if (req.user.role === 'STUDENT') {
    where.studentId = req.user.id;
  } else if (req.user.role === 'TEACHER' && req.user.teacherProfile) {
    where.assessment = { teacherProfileId: req.user.teacherProfile.id };
  }

  if (status) where.status = status;
  if (assessmentId) where.assessmentId = assessmentId;

  const submissions = await prisma.answerSubmission.findMany({
    where,
    include: {
      student: { select: { id: true, fullName: true, email: true, avatarUrl: true } },
      assessment: { include: { subject: true } },
      question: { select: { id: true, questionNumber: true, prompt: true, maxMarks: true } },
      ocrResult: true,
      aiEvaluation: true,
      teacherReview: true,
    },
    orderBy: { submittedAt: 'desc' },
  });

  res.json({ submissions });
}

export async function getSubmissionDetail(req, res) {
  const { id } = req.params;
  const submission = await prisma.answerSubmission.findUnique({
    where: { id },
    include: {
      student: { select: { id: true, fullName: true, email: true, avatarUrl: true } },
      assessment: { include: { subject: true } },
      question: {
        include: {
          rubrics: true,
          referenceAnswer: req.user.role !== 'STUDENT',
        },
      },
      ocrResult: true,
      aiEvaluation: true,
      teacherReview: { include: { reviewer: { select: { fullName: true } } } },
    },
  });

  if (!submission) {
    throw new AppError('Submission not found', 404);
  }

  if (req.user.role === 'STUDENT' && submission.studentId !== req.user.id) {
    throw new AppError('Forbidden: you can only view your own submissions', 403);
  }

  res.json({ submission });
}

export async function reviewSubmission(req, res) {
  const { id } = req.params;
  const { decision, finalMarks, comments, isPublished } = req.body;

  const submission = await prisma.answerSubmission.findUnique({
    where: { id },
    include: { question: true, assessment: true },
  });

  if (!submission) {
    throw new AppError('Submission not found', 404);
  }

  if (finalMarks > submission.question.maxMarks) {
    throw new AppError(`Final marks cannot exceed maximum marks (${submission.question.maxMarks})`, 400);
  }

  const review = await prisma.teacherReview.upsert({
    where: { submissionId: id },
    create: {
      submissionId: id,
      reviewerId: req.user.id,
      decision,
      finalMarks,
      comments: comments ? sanitizeText(comments) : null,
      isPublished,
    },
    update: {
      reviewerId: req.user.id,
      decision,
      finalMarks,
      comments: comments ? sanitizeText(comments) : null,
      isPublished,
      reviewedAt: new Date(),
    },
  });

  const updatedSubmission = await prisma.answerSubmission.update({
    where: { id },
    data: { status: isPublished ? 'PUBLISHED' : 'REVIEWED' },
    include: {
      student: { select: { id: true, fullName: true } },
      assessment: true,
      question: true,
      ocrResult: true,
      aiEvaluation: true,
      teacherReview: true,
    },
  });

  if (isPublished) {
    await createNotification({
      userId: submission.studentId,
      title: 'Answer Evaluation Published',
      message: `Your submission for "${submission.assessment.title}" has been reviewed (${finalMarks}/${submission.question.maxMarks}).`,
      type: 'SUCCESS',
      link: `/evaluations/${submission.id}`,
    });
  }

  await logAudit({
    actorId: req.user.id,
    action: 'SUBMISSION_REVIEWED',
    entityType: 'AnswerSubmission',
    entityId: id,
    metadata: { decision, finalMarks, isPublished },
    ipAddress: req.ip,
  });

  res.json({ review, submission: updatedSubmission });
}
