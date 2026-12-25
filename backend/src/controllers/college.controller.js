import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { AppError } from '../middleware/errorHandler.js';
import { sanitizeText } from '../utils/sanitize.js';
import { logAudit } from '../services/audit.service.js';
import { notifyMany } from '../services/notification.service.js';

export const createDepartmentSchema = z.object({
  code: z.string().min(2).max(15).toUpperCase(),
  name: z.string().min(2).max(120),
  description: z.string().max(500).optional(),
  headName: z.string().max(100).optional(),
});

export const createCourseSchema = z.object({
  code: z.string().min(2).max(20).toUpperCase(),
  title: z.string().min(3).max(150),
  description: z.string().max(500).optional(),
  credits: z.coerce.number().int().min(1).max(30).default(4),
  departmentId: z.string(),
  semester: z.coerce.number().int().min(1).max(12).default(1),
});

export const updateEnrollmentSchema = z.object({
  progressPct: z.coerce.number().int().min(0).max(100).optional(),
  completedModules: z.coerce.number().int().min(0).max(50).optional(),
  attendancePct: z.coerce.number().min(0).max(100).optional(),
  grade: z.string().max(10).optional().nullable(),
});

export const createSubjectSchema = z.object({
  code: z.string().min(2).max(20).toUpperCase(),
  name: z.string().min(2).max(120),
  description: z.string().max(500).optional(),
  category: z.string().max(50).default('Core'),
  colorTag: z.enum(['mint', 'lavender', 'peach', 'sage']).default('mint'),
  courseId: z.string(),
  teacherProfileId: z.string().optional(),
  totalModules: z.coerce.number().int().min(1).max(30).default(5),
});

export const createClassSchema = z.object({
  title: z.string().min(2).max(140),
  room: z.string().max(50).optional(),
  scheduleText: z.string().min(2).max(100),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  topic: z.string().max(200).optional(),
  departmentId: z.string(),
  subjectId: z.string(),
  teacherProfileId: z.string().optional(),
});

export const createAnnouncementSchema = z.object({
  title: z.string().min(3).max(150),
  content: z.string().min(5).max(2000),
  category: z.string().max(50).default('General'),
  targetRole: z.enum(['STUDENT', 'TEACHER', 'ADMIN']).optional().nullable(),
  pinned: z.boolean().default(false),
});

export async function getStudentDashboard(req, res) {
  const studentProfile = req.user.studentProfile;
  if (!studentProfile) {
    throw new AppError('Student profile not found', 404);
  }

  const [profile, enrollments, upcomingClasses, announcements, recentEvaluations, codingExams] =
    await Promise.all([
      prisma.studentProfile.findUnique({
        where: { id: studentProfile.id },
        include: { department: true },
      }),
      prisma.enrollment.findMany({
        where: { studentProfileId: studentProfile.id },
        include: {
          subject: {
            include: {
              teacherProfile: { include: { user: { select: { fullName: true, avatarUrl: true } } } },
            },
          },
        },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.class.findMany({
        where: {
          subject: {
            enrollments: { some: { studentProfileId: studentProfile.id } },
          },
        },
        include: {
          subject: true,
          teacherProfile: { include: { user: { select: { fullName: true, avatarUrl: true } } } },
        },
        orderBy: { startsAt: 'asc' },
        take: 6,
      }),
      prisma.announcement.findMany({
        where: { OR: [{ targetRole: null }, { targetRole: 'STUDENT' }] },
        include: { author: { select: { fullName: true, role: true } } },
        orderBy: [{ pinned: 'desc' }, { publishedAt: 'desc' }],
        take: 5,
      }),
      prisma.answerSubmission.findMany({
        where: { studentId: req.user.id },
        include: {
          assessment: { include: { subject: true } },
          aiEvaluation: true,
          teacherReview: true,
        },
        orderBy: { submittedAt: 'desc' },
        take: 5,
      }),
      prisma.codingExam.findMany({
        where: { isPublished: true },
        include: {
          subject: true,
          _count: { select: { questions: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 4,
      }),
    ]);

  const completedAssessments = await prisma.answerSubmission.count({
    where: { studentId: req.user.id, status: { in: ['REVIEWED', 'PUBLISHED', 'AI_COMPLETED'] } },
  });

  res.json({
    profile,
    stats: {
      points: profile?.points || 0,
      badgesCount: profile?.badgesCount || 0,
      certificatesCount: profile?.certificatesCount || 0,
      enrolledSubjects: enrollments.length,
      upcomingClassesCount: upcomingClasses.length,
      completedAssessments,
    },
    enrollments,
    upcomingClasses,
    announcements,
    recentEvaluations,
    codingExams,
  });
}

export async function getTeacherDashboard(req, res) {
  const teacherProfile = req.user.teacherProfile;
  if (!teacherProfile) {
    throw new AppError('Teacher profile not found', 404);
  }

  const [subjects, classes, pendingReviews, upcomingExams, announcements] = await Promise.all([
    prisma.subject.findMany({
      where: { teacherProfileId: teacherProfile.id },
      include: { _count: { select: { enrollments: true, assessments: true } } },
    }),
    prisma.class.findMany({
      where: { teacherProfileId: teacherProfile.id },
      include: { subject: true },
      orderBy: { startsAt: 'asc' },
      take: 6,
    }),
    prisma.answerSubmission.findMany({
      where: {
        assessment: { teacherProfileId: teacherProfile.id },
        status: { in: ['AI_COMPLETED', 'OCR_COMPLETED', 'UPLOADED'] },
      },
      include: {
        student: { select: { id: true, fullName: true, email: true } },
        assessment: { include: { subject: true } },
        aiEvaluation: true,
      },
      orderBy: { submittedAt: 'desc' },
      take: 8,
    }),
    prisma.codingExam.findMany({
      where: { teacherProfileId: teacherProfile.id },
      include: {
        subject: true,
        _count: { select: { questions: true, submissions: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
    prisma.announcement.findMany({
      where: { OR: [{ targetRole: null }, { targetRole: 'TEACHER' }] },
      include: { author: { select: { fullName: true } } },
      orderBy: [{ pinned: 'desc' }, { publishedAt: 'desc' }],
      take: 5,
    }),
  ]);

  const totalStudents = subjects.reduce((sum, s) => sum + s._count.enrollments, 0);

  // Real review activity over the last 7 days
  const sevenDaysAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
  const recentReviews = await prisma.teacherReview.findMany({
    where: {
      reviewerId: req.user.id,
      reviewedAt: { gte: sevenDaysAgo },
    },
    select: { reviewedAt: true },
  });

  const dayMap = new Map();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const label = d.toLocaleDateString('en-US', { weekday: 'short' });
    dayMap.set(d.toISOString().slice(0, 10), { day: label, count: 0 });
  }
  for (const r of recentReviews) {
    const key = r.reviewedAt.toISOString().slice(0, 10);
    if (dayMap.has(key)) dayMap.get(key).count += 1;
  }

  res.json({
    stats: {
      assignedSubjects: subjects.length,
      totalStudents,
      pendingReviewsCount: pendingReviews.length,
      upcomingExamsCount: upcomingExams.length,
    },
    reviewActivity: Array.from(dayMap.values()),
    subjects,
    classes,
    pendingReviews,
    upcomingExams,
    announcements,
  });
}

export async function listDepartments(_req, res) {
  const departments = await prisma.department.findMany({
    include: {
      _count: { select: { courses: true, students: true, teachers: true } },
    },
    orderBy: { name: 'asc' },
  });
  res.json({ departments });
}

export async function createDepartment(req, res) {
  const department = await prisma.department.create({
    data: {
      code: sanitizeText(req.body.code),
      name: sanitizeText(req.body.name),
      description: req.body.description ? sanitizeText(req.body.description) : null,
      headName: req.body.headName ? sanitizeText(req.body.headName) : null,
    },
  });
  await logAudit({
    actorId: req.user.id,
    action: 'DEPARTMENT_CREATED',
    entityType: 'Department',
    entityId: department.id,
    ipAddress: req.ip,
  });
  res.status(201).json({ department });
}

export async function listCourses(req, res) {
  const { departmentId } = req.query;
  const courses = await prisma.course.findMany({
    where: departmentId ? { departmentId } : undefined,
    include: {
      department: true,
      _count: { select: { subjects: true } },
    },
    orderBy: { code: 'asc' },
  });
  res.json({ courses });
}

export async function createCourse(req, res) {
  const course = await prisma.course.create({
    data: {
      code: sanitizeText(req.body.code),
      title: sanitizeText(req.body.title),
      description: req.body.description ? sanitizeText(req.body.description) : null,
      credits: req.body.credits,
      departmentId: req.body.departmentId,
      semester: req.body.semester,
    },
    include: { department: true },
  });
  await logAudit({
    actorId: req.user.id,
    action: 'COURSE_CREATED',
    entityType: 'Course',
    entityId: course.id,
    ipAddress: req.ip,
  });
  res.status(201).json({ course });
}

export async function listSubjects(req, res) {
  const { search = '', category = '', page = 1, limit = 20 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const where = {
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { code: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
    ...(category && category !== 'All' ? { category } : {}),
  };

  const [subjects, total] = await Promise.all([
    prisma.subject.findMany({
      where,
      include: {
        course: { include: { department: true } },
        teacherProfile: { include: { user: { select: { fullName: true, avatarUrl: true } } } },
        _count: { select: { enrollments: true, classes: true } },
      },
      skip,
      take: Number(limit),
      orderBy: { name: 'asc' },
    }),
    prisma.subject.count({ where }),
  ]);

  res.json({
    subjects,
    pagination: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
  });
}

export async function createSubject(req, res) {
  const teacherProfileId = req.body.teacherProfileId || req.user.teacherProfile?.id || null;
  const subject = await prisma.subject.create({
    data: {
      code: sanitizeText(req.body.code),
      name: sanitizeText(req.body.name),
      description: req.body.description ? sanitizeText(req.body.description) : null,
      category: sanitizeText(req.body.category),
      colorTag: req.body.colorTag,
      courseId: req.body.courseId,
      teacherProfileId,
      totalModules: req.body.totalModules,
    },
  });
  res.status(201).json({ subject });
}

export async function listClasses(req, res) {
  const { subjectId } = req.query;
  const where = {};
  if (subjectId) where.subjectId = subjectId;
  if (req.user.role === 'STUDENT' && req.user.studentProfile) {
    where.subject = { enrollments: { some: { studentProfileId: req.user.studentProfile.id } } };
  }

  const classes = await prisma.class.findMany({
    where,
    include: {
      subject: true,
      department: true,
      teacherProfile: { include: { user: { select: { fullName: true, avatarUrl: true } } } },
    },
    orderBy: { startsAt: 'asc' },
  });
  res.json({ classes });
}

export async function createClass(req, res) {
  const teacherProfileId = req.body.teacherProfileId || req.user.teacherProfile?.id;
  if (!teacherProfileId) {
    throw new AppError('A teacher profile is required to create a class', 400);
  }

  const created = await prisma.class.create({
    data: {
      title: sanitizeText(req.body.title),
      room: req.body.room ? sanitizeText(req.body.room) : null,
      scheduleText: sanitizeText(req.body.scheduleText),
      startsAt: new Date(req.body.startsAt),
      endsAt: new Date(req.body.endsAt),
      topic: req.body.topic ? sanitizeText(req.body.topic) : null,
      departmentId: req.body.departmentId,
      subjectId: req.body.subjectId,
      teacherProfileId,
    },
    include: { subject: true },
  });

  res.status(201).json({ class: created });
}

export async function deleteClass(req, res) {
  const { id } = req.params;
  const existing = await prisma.class.findUnique({ where: { id } });
  if (!existing) throw new AppError('Class not found', 404);
  if (req.user.role !== 'ADMIN' && existing.teacherProfileId !== req.user.teacherProfile?.id) {
    throw new AppError('Forbidden: you can only remove your own classes', 403);
  }
  await prisma.class.delete({ where: { id } });
  res.json({ message: 'Class removed' });
}

export async function listSubjectEnrollments(req, res) {
  const { id } = req.params;
  const subject = await prisma.subject.findUnique({ where: { id } });
  if (!subject) throw new AppError('Subject not found', 404);
  if (req.user.role === 'TEACHER' && subject.teacherProfileId !== req.user.teacherProfile?.id) {
    throw new AppError('Forbidden: not assigned to this subject', 403);
  }

  const enrollments = await prisma.enrollment.findMany({
    where: { subjectId: id },
    include: {
      studentProfile: {
        include: {
          user: { select: { id: true, fullName: true, email: true, avatarUrl: true } },
          department: { select: { code: true } },
        },
      },
    },
    orderBy: { studentProfile: { rollNumber: 'asc' } },
  });
  res.json({ enrollments });
}

export async function updateEnrollment(req, res) {
  const { id } = req.params;
  const existing = await prisma.enrollment.findUnique({
    where: { id },
    include: { subject: true },
  });
  if (!existing) throw new AppError('Enrollment not found', 404);
  if (req.user.role === 'TEACHER' && existing.subject.teacherProfileId !== req.user.teacherProfile?.id) {
    throw new AppError('Forbidden: you can only update enrollments for your assigned subjects', 403);
  }

  const updated = await prisma.enrollment.update({
    where: { id },
    data: {
      ...(req.body.progressPct !== undefined ? { progressPct: req.body.progressPct } : {}),
      ...(req.body.completedModules !== undefined ? { completedModules: req.body.completedModules } : {}),
      ...(req.body.attendancePct !== undefined ? { attendancePct: req.body.attendancePct } : {}),
      ...(req.body.grade !== undefined ? { grade: req.body.grade ? sanitizeText(req.body.grade) : null } : {}),
    },
  });
  res.json({ enrollment: updated });
}

export async function getAcademicRecords(req, res) {
  const studentProfile = req.user.studentProfile;
  if (!studentProfile) {
    throw new AppError('Only students have academic records', 403);
  }

  const [profile, enrollments] = await Promise.all([
    prisma.studentProfile.findUnique({
      where: { id: studentProfile.id },
      include: { department: true },
    }),
    prisma.enrollment.findMany({
      where: { studentProfileId: studentProfile.id },
      include: {
        subject: {
          include: {
            course: true,
            teacherProfile: { include: { user: { select: { fullName: true } } } },
          },
        },
      },
      orderBy: { enrolledAt: 'desc' },
    }),
  ]);

  res.json({ profile, enrollments });
}

export async function listAnnouncements(req, res) {
  const { category = '', page = 1, limit = 15 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const where = {
    ...(req.user.role !== 'ADMIN' ? { OR: [{ targetRole: null }, { targetRole: req.user.role }] } : {}),
    ...(category && category !== 'All' ? { category } : {}),
  };

  const [announcements, total] = await Promise.all([
    prisma.announcement.findMany({
      where,
      include: { author: { select: { fullName: true, role: true } } },
      orderBy: [{ pinned: 'desc' }, { publishedAt: 'desc' }],
      skip,
      take: Number(limit),
    }),
    prisma.announcement.count({ where }),
  ]);

  res.json({
    announcements,
    pagination: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
  });
}

export async function createAnnouncement(req, res) {
  const announcement = await prisma.announcement.create({
    data: {
      title: sanitizeText(req.body.title),
      content: sanitizeText(req.body.content),
      category: sanitizeText(req.body.category),
      targetRole: req.body.targetRole || null,
      pinned: req.body.pinned,
      authorId: req.user.id,
    },
    include: { author: { select: { fullName: true, role: true } } },
  });

  await logAudit({
    actorId: req.user.id,
    action: 'ANNOUNCEMENT_CREATED',
    entityType: 'Announcement',
    entityId: announcement.id,
    ipAddress: req.ip,
  });

  const targetUsers = await prisma.user.findMany({
    where: {
      status: 'ACTIVE',
      id: { not: req.user.id },
      ...(req.body.targetRole ? { role: req.body.targetRole } : {}),
    },
    select: { id: true },
  });
  await notifyMany(
    targetUsers.map((u) => u.id),
    {
      title: `New Announcement: ${announcement.title}`,
      message: announcement.content.slice(0, 140),
      type: 'INFO',
      link: '/announcements',
    }
  );

  res.status(201).json({ announcement });
}

export async function deleteAnnouncement(req, res) {
  const { id } = req.params;
  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) throw new AppError('Announcement not found', 404);
  if (req.user.role !== 'ADMIN' && existing.authorId !== req.user.id) {
    throw new AppError('Forbidden: you can only delete your own announcements', 403);
  }
  await prisma.announcement.delete({ where: { id } });
  res.json({ message: 'Announcement deleted' });
}
