import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import { logAudit } from '../services/audit.service.js';
import { sanitizeText } from '../utils/sanitize.js';

export const registerSchema = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  fullName: z.string().min(2).max(100),
  role: z.enum(['STUDENT', 'TEACHER']).default('STUDENT'),
  departmentId: z.string().optional(),
  rollNumber: z.string().optional(),
  employeeId: z.string().optional(),
  semester: z.coerce.number().int().min(1).max(12).optional(),
  batchYear: z.coerce.number().int().min(2000).max(2035).optional(),
});

export const loginSchema = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(1),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email().toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10),
  newPassword: z.string().min(8).max(100),
});

export const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(100).optional(),
  phone: z.string().max(25).optional().nullable(),
  avatarUrl: z.string().url().optional().nullable(),
});

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function signAccessToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.jwtAccessSecret, {
    expiresIn: env.jwtAccessExpiresIn,
  });
}

async function issueSessionTokens(user) {
  const accessToken = signAccessToken(user);
  const rawRefreshToken = crypto.randomBytes(48).toString('hex');
  const tokenHash = hashToken(rawRefreshToken);

  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await prisma.refreshToken.create({
    data: {
      tokenHash,
      userId: user.id,
      expiresAt,
    },
  });

  return { accessToken, refreshToken: rawRefreshToken };
}

export async function register(req, res) {
  const { email, password, fullName, role, departmentId, rollNumber, employeeId, semester, batchYear } = req.body;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError('An account with this email already exists', 409);
  }

  let dept = null;
  if (departmentId) {
    dept = await prisma.department.findUnique({ where: { id: departmentId } });
  } else {
    dept = await prisma.department.findFirst();
  }

  if (!dept) {
    dept = await prisma.department.create({
      data: {
        code: 'CSE',
        name: 'Computer Science & Engineering',
        description: 'Default engineering department',
      },
    });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const cleanName = sanitizeText(fullName);

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      fullName: cleanName,
      role,
      ...(role === 'STUDENT'
        ? {
            studentProfile: {
              create: {
                rollNumber: rollNumber || `YCP-${Date.now().toString().slice(-6)}`,
                departmentId: dept.id,
                semester: semester || 1,
                batchYear: batchYear || new Date().getFullYear(),
              },
            },
          }
        : {
            teacherProfile: {
              create: {
                employeeId: employeeId || `FAC-${Date.now().toString().slice(-6)}`,
                departmentId: dept.id,
              },
            },
          }),
    },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      status: true,
      avatarUrl: true,
      studentProfile: true,
      teacherProfile: true,
    },
  });

  const tokens = await issueSessionTokens(user);
  await logAudit({
    actorId: user.id,
    action: 'USER_REGISTERED',
    entityType: 'User',
    entityId: user.id,
    ipAddress: req.ip,
  });

  res.status(201).json({
    user,
    ...tokens,
  });
}

export async function login(req, res) {
  const { email, password } = req.body;

  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      studentProfile: { include: { department: true } },
      teacherProfile: { include: { department: true } },
    },
  });

  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  if (user.status !== 'ACTIVE') {
    throw new AppError(`Your account is ${user.status.toLowerCase()}. Please contact administration.`, 403);
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new AppError('Invalid email or password', 401);
  }

  const tokens = await issueSessionTokens(user);
  await logAudit({
    actorId: user.id,
    action: 'USER_LOGIN',
    entityType: 'User',
    entityId: user.id,
    ipAddress: req.ip,
  });

  const { passwordHash: _ph, resetToken: _rt, resetTokenExpiry: _rte, ...safeUser } = user;
  res.json({
    user: safeUser,
    ...tokens,
  });
}

export async function refresh(req, res) {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    throw new AppError('Refresh token is required', 400);
  }

  const tokenHash = hashToken(refreshToken);
  const existing = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!existing || existing.revokedAt || existing.expiresAt < new Date()) {
    throw new AppError('Invalid or expired refresh token', 401);
  }

  await prisma.refreshToken.update({
    where: { id: existing.id },
    data: { revokedAt: new Date() },
  });

  const tokens = await issueSessionTokens(existing.user);
  res.json(tokens);
}

export async function logout(req, res) {
  const { refreshToken } = req.body || {};
  if (refreshToken) {
    await prisma.refreshToken.updateMany({
      where: { tokenHash: hashToken(refreshToken) },
      data: { revokedAt: new Date() },
    });
  }
  res.json({ message: 'Logged out successfully' });
}

export async function forgotPassword(req, res) {
  const { email } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });

  // Always return 200 to prevent account enumeration
  if (!user) {
    return res.json({
      message: 'If an account exists for that email, a password reset link has been generated.',
    });
  }

  const rawResetToken = crypto.randomBytes(32).toString('hex');
  await prisma.user.update({
    where: { id: user.id },
    data: {
      resetToken: hashToken(rawResetToken),
      resetTokenExpiry: new Date(Date.now() + 60 * 60 * 1000),
    },
  });

  res.json({
    message: 'If an account exists for that email, a password reset link has been generated.',
    // Returned only in development for local testing without SMTP
    ...(env.nodeEnv === 'development' ? { devResetToken: rawResetToken } : {}),
  });
}

export async function resetPassword(req, res) {
  const { token, newPassword } = req.body;
  const tokenHash = hashToken(token);

  const user = await prisma.user.findFirst({
    where: {
      resetToken: tokenHash,
      resetTokenExpiry: { gt: new Date() },
    },
  });

  if (!user) {
    throw new AppError('Invalid or expired password reset token', 400);
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash,
      resetToken: null,
      resetTokenExpiry: null,
    },
  });

  await prisma.refreshToken.updateMany({
    where: { userId: user.id, revokedAt: null },
    data: { revokedAt: new Date() },
  });

  res.json({ message: 'Password has been reset successfully. Please sign in.' });
}

export async function getMe(req, res) {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      status: true,
      avatarUrl: true,
      phone: true,
      createdAt: true,
      studentProfile: { include: { department: true } },
      teacherProfile: { include: { department: true } },
    },
  });
  res.json({ user });
}

export async function updateMe(req, res) {
  const data = {};
  if (req.body.fullName !== undefined) data.fullName = sanitizeText(req.body.fullName);
  if (req.body.phone !== undefined) data.phone = req.body.phone ? sanitizeText(req.body.phone) : null;
  if (req.body.avatarUrl !== undefined) data.avatarUrl = req.body.avatarUrl;

  const user = await prisma.user.update({
    where: { id: req.user.id },
    data,
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      status: true,
      avatarUrl: true,
      phone: true,
      studentProfile: { include: { department: true } },
      teacherProfile: { include: { department: true } },
    },
  });

  res.json({ user });
}
