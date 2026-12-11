import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import apiRoutes from './routes/api';
import {
  apiLimiter,
  enforceSameOriginForMutations,
  errorHandler,
  sanitizeRequestInputs,
} from './middleware';
import { getDbStatus, initDatabase } from './db/mysql';
import { startStudyReminderScheduler } from './services/studyReminderService';

export { initDatabase };

export function createApiApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const allowedOrigins = (
    process.env.CORS_ORIGIN || 'http://localhost:3000,http://127.0.0.1:3000'
  )
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    helmet({
      frameguard: { action: 'deny' },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      crossOriginResourcePolicy: { policy: 'same-site' },
      hsts:
        process.env.NODE_ENV === 'production'
          ? { maxAge: 31536000, includeSubDomains: true }
          : false,
    })
  );
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
    })
  );
  app.use(cookieParser());
  // Tight default JSON body limit (512kb); allow 5mb on poster, bulk MCQ, and payment screenshot routes.
  app.use('/api/v1/admin/poster', express.json({ limit: '5mb' }));
  app.use('/api/v1/admin/mcqs/bulk', express.json({ limit: '5mb' }));
  app.use('/api/v1/auth/signup', express.json({ limit: '5mb' }));
  app.use('/api/v1/payment/resubmit', express.json({ limit: '5mb' }));
  app.use('/api/v1/payment/submit-authenticated', express.json({ limit: '5mb' }));
  app.use(express.json({ limit: '512kb' }));
  app.use(sanitizeRequestInputs);
  app.use(enforceSameOriginForMutations(allowedOrigins));
  app.use('/api', apiLimiter);
  app.use(['/api/v1/admin', '/api/v1/auth', '/api/v1/dashboard'], (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    next();
  });

  app.get('/health', (_req, res) => {
    const mysql = getDbStatus();
    res.json({
      ok: true,
      service: 'nsctpreparation-backend',
      databaseMode: mysql.connected ? 'mysql' : 'local-file',
      mysqlConnected: mysql.connected,
      mysqlError: process.env.NODE_ENV === 'production' ? undefined : mysql.error,
    });
  });

  app.use('/api', apiRoutes);
  app.use(errorHandler);

  return app;
}

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  await initDatabase();
  const app = createApiApp();
  app.listen(PORT, () => {
    console.log(`nsctpreparation backend running on http://localhost:${PORT}`);
    startStudyReminderScheduler();
  });
}

if (require.main === module) {
  start();
}
