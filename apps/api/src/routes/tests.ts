import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate } from '../middleware/auth.js';
import { AppError } from '../middleware/error-handler.js';

export const testsRouter = Router();

testsRouter.use(authenticate);

// Get pending tests for current user
testsRouter.get('/my-tests', async (req, res) => {
  const { userId, role } = req.user!;

  const where = role === 'station_manager'
    ? {
        site: { users: { some: { userId } } },
        status: { in: ['pending', 'overdue'] },
      }
    : { status: { in: ['pending', 'overdue'] } };

  const tests = await prisma.testAssignment.findMany({
    where,
    include: {
      testDefinition: true,
      site: { select: { id: true, name: true } },
    },
    orderBy: [{ status: 'asc' }, { dueDate: 'asc' }],
  });

  res.json({ tests });
});

const completeTestSchema = z.object({
  controlDate: z.coerce.date(),
  isConform: z.boolean(),
  comment: z.string().optional(),
});

// Complete a test
testsRouter.post('/:id/complete', async (req, res) => {
  const { id } = req.params;
  const { controlDate, isConform, comment } = completeTestSchema.parse(req.body);

  const assignment = await prisma.testAssignment.findUnique({
    where: { id },
    include: { testDefinition: true, site: true },
  });

  if (!assignment) {
    throw new AppError(404, 'Test non trouvé');
  }

  if (assignment.status === 'completed_ok' || assignment.status === 'completed_nok') {
    throw new AppError(400, 'Ce test a déjà été réalisé');
  }

  // Validate control date is within the test period
  if (controlDate < assignment.periodStart || controlDate > assignment.periodEnd) {
    throw new AppError(400, 'La date de contrôle doit être dans la période du test');
  }

  const updated = await prisma.testAssignment.update({
    where: { id },
    data: {
      status: isConform ? 'completed_ok' : 'completed_nok',
      completedAt: new Date(),
      completedBy: req.user!.userId,
      controlDate,
      isConform,
      comment,
    },
    include: { testDefinition: true, site: true },
  });

  res.json({ test: updated });
});

// Get test history for a site
testsRouter.get('/site/:siteId', async (req, res) => {
  const { siteId } = req.params;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Number(req.query.limit) || 20);

  const [tests, total] = await Promise.all([
    prisma.testAssignment.findMany({
      where: { siteId },
      include: { testDefinition: true },
      orderBy: { dueDate: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.testAssignment.count({ where: { siteId } }),
  ]);

  res.json({
    tests,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});
