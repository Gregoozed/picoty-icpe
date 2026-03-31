import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { config } from './lib/config.js';
import { logger } from './lib/logger.js';
import { connectDatabase } from './db/index.js';
import './db/models/index.js'; // Register models & associations
import { errorHandler } from './middleware/error-handler.js';
import { requestLogger } from './middleware/request-logger.js';
import { authenticate } from './middleware/auth.js';
import { authRouter } from './routes/auth.js';
import { sitesRouter } from './routes/sites.js';
import { testsRouter } from './routes/tests.js';
import { healthRouter } from './routes/health.js';
import { conformityRouter } from './routes/conformity.js';
import { notificationsRouter } from './routes/notifications.js';
import { documentsRouter } from './routes/documents.js';
import { usersRouter } from './routes/users.js';
import { interventionsRouter } from './routes/interventions.js';
import { auditRouter } from './routes/audit.js';
import { searchRouter } from './routes/search.js';
import { supplyRouter } from './routes/supplies.js';
import { startScheduler } from './jobs/scheduler.js';

const app = express();

// Security
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "blob:", "https://*.basemaps.cartocdn.com"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      frameSrc: ["'self'"],
      formAction: ["'self'"],
    },
  },
}));
app.use(cors({
  origin: config.corsOrigin,
  credentials: true,
}));
// Global rate limit: 200 req/min per IP
app.use(rateLimit({
  windowMs: 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
}));

// Strict rate limit for login attempts: 10 per 15min per IP
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { message: 'Trop de tentatives, réessayez dans 15 minutes' } },
  skip: (req) => !['POST'].includes(req.method), // Only limit POST (login/demo-login), not GET (/me, /demo-accounts)
});

// HTTPS redirect in production
if (config.env === 'production') {
  app.use((req, res, next) => {
    if (req.header('x-forwarded-proto') !== 'https') {
      return res.redirect(301, `https://${req.header('host')}${req.url}`);
    }
    next();
  });
}

// Cookie & body parsing
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));

// Logging
app.use(requestLogger);

// Static file serving (uploads with auth)
app.use('/uploads', authenticate, express.static(path.resolve('uploads')));

// Routes
app.use('/api/v1/health', healthRouter);
app.use('/api/v1/auth', loginLimiter, authRouter);
app.use('/api/v1/sites', sitesRouter);
app.use('/api/v1/tests', testsRouter);
app.use('/api/v1/conformity', conformityRouter);
app.use('/api/v1/notifications', notificationsRouter);
app.use('/api/v1/documents', documentsRouter);
app.use('/api/v1/users', usersRouter);
app.use('/api/v1/interventions', interventionsRouter);
app.use('/api/v1/audit', auditRouter);
app.use('/api/v1/search', searchRouter);
app.use('/api/v1/supplies', supplyRouter);

// Error handling
app.use(errorHandler);

async function start() {
  await connectDatabase();
  startScheduler();
  app.listen(config.port, () => {
    logger.info(`API server running on port ${config.port}`);
  });
}

start();

export { app };
