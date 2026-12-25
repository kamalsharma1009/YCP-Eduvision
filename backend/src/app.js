import express from 'express';
import path from 'node:path';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { generalLimiter } from './middleware/rateLimiter.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.routes.js';
import collegeRoutes from './routes/college.routes.js';
import evaluationRoutes from './routes/evaluation.routes.js';
import assignmentRoutes from './routes/assignment.routes.js';
import codingRoutes from './routes/coding.routes.js';
import marketplaceRoutes from './routes/marketplace.routes.js';
import adminRoutes from './routes/admin.routes.js';

const app = express();

app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: env.frontendUrl.split(',').map((s) => s.trim()),
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(generalLimiter);

// Serve local uploads in development
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'ycp-eduvision-backend',
    aiDemoMode: env.aiDemoMode,
    codingDemoMode: env.codingDemoMode,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/college', collegeRoutes);
app.use('/api/evaluations', evaluationRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/coding', codingRoutes);
app.use('/api/marketplace', marketplaceRoutes);
app.use('/api', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
