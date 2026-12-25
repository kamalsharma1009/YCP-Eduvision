import app from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';

app.listen(env.port, () => {
  logger.info(`YCP EduVision backend listening on http://localhost:${env.port}`, {
    nodeEnv: env.nodeEnv,
    aiDemoMode: env.aiDemoMode,
    codingDemoMode: env.codingDemoMode,
  });
});
