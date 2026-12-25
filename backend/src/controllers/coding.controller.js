import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { AppError } from '../middleware/errorHandler.js';
import { executeCodeAgainstTestCases, runCustomCode } from '../services/code-execution/codeExecution.service.js';
import { logAudit } from '../services/audit.service.js';
import { sanitizeText } from '../utils/sanitize.js';

export const createCodingExamSchema = z.object({
  title: z.string().min(3).max(160),
  description: z.string().max(1500).optional(),
  instructions: z.string().max(4000).optional(),
  subjectId: z.string(),
  durationMinutes: z.coerce.number().int().min(10).max(300).default(60),
  allowedLanguages: z.array(z.enum(['C', 'CPP', 'JAVA', 'PYTHON'])).min(1),
  questions: z
    .array(
      z.object({
        title: z.string().min(3).max(160),
        description: z.string().min(10).max(6000),
        inputFormat: z.string().min(2).max(1500),
        outputFormat: z.string().min(2).max(1500),
        constraints: z.string().min(2).max(1500),
        sampleInput: z.string().max(2000),
        sampleOutput: z.string().max(2000),
        marks: z.coerce.number().int().min(1).max(200).default(20),
        timeLimitSec: z.coerce.number().min(0.5).max(10).default(2.0),
        memoryLimitKb: z.coerce.number().int().min(32768).max(524288).default(262144),
        testCases: z
          .array(
            z.object({
              input: z.string(),
              expectedOutput: z.string(),
              isHidden: z.boolean().default(true),
              weight: z.coerce.number().int().min(1).default(1),
            })
          )
          .min(1),
      })
    )
    .min(1),
});

export const runCodeSchema = z.object({
  language: z.enum(['C', 'CPP', 'JAVA', 'PYTHON']),
  sourceCode: z.string().min(1).max(50000),
  stdin: z.string().max(10000).default(''),
});

export const submitCodeSchema = z.object({
  examId: z.string(),
  questionId: z.string(),
  language: z.enum(['C', 'CPP', 'JAVA', 'PYTHON']),
  sourceCode: z.string().min(1).max(50000),
});

export async function listCodingExams(req, res) {
  const where = req.user.role === 'STUDENT' ? { isPublished: true } : {};
  const exams = await prisma.codingExam.findMany({
    where,
    include: {
      subject: true,
      teacherProfile: { include: { user: { select: { fullName: true } } } },
      _count: { select: { questions: true, submissions: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ exams });
}

export async function getCodingExamDetail(req, res) {
  const { id } = req.params;
  const isStudent = req.user.role === 'STUDENT';

  const exam = await prisma.codingExam.findUnique({
    where: { id },
    include: {
      subject: true,
      teacherProfile: { include: { user: { select: { fullName: true } } } },
      questions: {
        include: {
          // NEVER send hidden test cases to students
          testCases: isStudent ? { where: { isHidden: false } } : true,
        },
      },
    },
  });

  if (!exam) {
    throw new AppError('Coding exam not found', 404);
  }

  res.json({ exam });
}

export async function createCodingExam(req, res) {
  const teacherProfile = req.user.teacherProfile;
  if (!teacherProfile) {
    throw new AppError('Teacher profile required to create coding exams', 403);
  }

  const exam = await prisma.codingExam.create({
    data: {
      title: sanitizeText(req.body.title),
      description: req.body.description ? sanitizeText(req.body.description) : null,
      instructions: req.body.instructions ? sanitizeText(req.body.instructions) : null,
      subjectId: req.body.subjectId,
      teacherProfileId: teacherProfile.id,
      durationMinutes: req.body.durationMinutes,
      allowedLanguages: req.body.allowedLanguages,
      questions: {
        create: req.body.questions.map((q) => ({
          title: sanitizeText(q.title),
          description: sanitizeText(q.description),
          inputFormat: sanitizeText(q.inputFormat),
          outputFormat: sanitizeText(q.outputFormat),
          constraints: sanitizeText(q.constraints),
          sampleInput: q.sampleInput,
          sampleOutput: q.sampleOutput,
          marks: q.marks,
          timeLimitSec: q.timeLimitSec,
          memoryLimitKb: q.memoryLimitKb,
          testCases: {
            create: q.testCases.map((tc) => ({
              input: tc.input,
              expectedOutput: tc.expectedOutput,
              isHidden: tc.isHidden,
              weight: tc.weight,
            })),
          },
        })),
      },
    },
    include: {
      subject: true,
      questions: { include: { testCases: true } },
    },
  });

  await logAudit({
    actorId: req.user.id,
    action: 'CODING_EXAM_CREATED',
    entityType: 'CodingExam',
    entityId: exam.id,
    ipAddress: req.ip,
  });

  res.status(201).json({ exam });
}

export async function runCustom(req, res) {
  const { language, sourceCode, stdin } = req.body;
  const result = await runCustomCode({ sourceCode, language, stdin });
  res.json({ result });
}

export async function submitCode(req, res) {
  const { examId, questionId, language, sourceCode } = req.body;

  const question = await prisma.codingQuestion.findFirst({
    where: { id: questionId, examId },
    include: {
      exam: true,
      testCases: true,
    },
  });

  if (!question) {
    throw new AppError('Coding exam question not found', 404);
  }

  if (!question.exam.allowedLanguages.includes(language)) {
    throw new AppError(`Language ${language} is not permitted for this exam`, 400);
  }

  const execution = await executeCodeAgainstTestCases({
    sourceCode,
    language,
    testCases: question.testCases,
    timeLimitSec: question.timeLimitSec,
    memoryLimitKb: question.memoryLimitKb,
  });

  const totalWeight = execution.results.reduce((acc, r) => acc + r.weight, 0);
  const earnedWeight = execution.results
    .filter((r) => r.passed)
    .reduce((acc, r) => acc + r.weight, 0);
  const score = totalWeight > 0 ? Number(((earnedWeight / totalWeight) * question.marks).toFixed(2)) : 0;
  const passedCount = execution.results.filter((r) => r.passed).length;

  const submission = await prisma.codeSubmission.create({
    data: {
      examId,
      questionId,
      studentId: req.user.id,
      language,
      sourceCode,
      status: execution.overallStatus,
      score,
      maxScore: question.marks,
      passedCount,
      totalCount: execution.results.length,
      compileOutput: execution.compileOutput,
      isDemoMode: execution.isDemoMode,
      executionResults: {
        create: execution.results.map((r) => ({
          testCaseId: r.testCaseId,
          passed: r.passed,
          status: r.status,
          actualOutput: r.actualOutput,
          stderr: r.stderr,
          timeSec: r.timeSec,
          memoryKb: r.memoryKb,
        })),
      },
    },
    include: {
      question: { select: { id: true, title: true, marks: true } },
      executionResults: {
        include: {
          testCase: { select: { id: true, isHidden: true, input: true, expectedOutput: true } },
        },
      },
    },
  });

  // Mask hidden test case inputs/outputs in API response
  const sanitizedResults = submission.executionResults.map((er) => ({
    id: er.id,
    passed: er.passed,
    status: er.status,
    timeSec: er.timeSec,
    memoryKb: er.memoryKb,
    isHidden: er.testCase.isHidden,
    ...(er.testCase.isHidden
      ? {}
      : {
          input: er.testCase.input,
          expectedOutput: er.testCase.expectedOutput,
          actualOutput: er.actualOutput,
          stderr: er.stderr,
        }),
  }));

  res.status(201).json({
    submission: {
      ...submission,
      executionResults: sanitizedResults,
    },
  });
}

export async function listCodeSubmissions(req, res) {
  const { examId } = req.query;
  const where = {};

  if (req.user.role === 'STUDENT') {
    where.studentId = req.user.id;
  } else if (req.user.role === 'TEACHER' && req.user.teacherProfile) {
    where.exam = { teacherProfileId: req.user.teacherProfile.id };
  }

  if (examId) where.examId = examId;

  const submissions = await prisma.codeSubmission.findMany({
    where,
    include: {
      student: { select: { id: true, fullName: true, email: true } },
      exam: { select: { id: true, title: true } },
      question: { select: { id: true, title: true, marks: true } },
    },
    orderBy: { submittedAt: 'desc' },
  });

  res.json({ submissions });
}
