import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { config } from './lib/config.js';
import { logger } from './lib/logger.js';
import { connectDatabase } from './db/index.js';
import './db/models/index.js'; // Register models & associations
import { errorHandler } from './middleware/error-handler.js';
import { requestLogger } from './middleware/request-logger.js';
import { authRouter } from './routes/auth.js';
import { sitesRouter } from './routes/sites.js';
import { testsRouter } from './routes/tests.js';
import { healthRouter } from './routes/health.js';
import { conformityRouter } from './routes/conformity.js';
import { startScheduler } from './jobs/scheduler.js';

const app = express();

// Security
app.use(helmet());
app.use(cors({
  origin: config.corsOrigin,
  credentials: true,
}));
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));

// Logging
app.use(requestLogger);

// Routes
app.use('/api/v1/health', healthRouter);
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/sites', sitesRouter);
app.use('/api/v1/tests', testsRouter);
app.use('/api/v1/conformity', conformityRouter);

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
