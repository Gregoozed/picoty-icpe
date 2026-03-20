import { Router } from 'express';
import { z } from 'zod';
import { Op } from 'sequelize';
import { TestAssignment, TestDefinition, Site, UserSite } from '../db/models/index.js';
import { authenticate } from '../middleware/auth.js';
import { AppError } from '../middleware/error-handler.js';

export const testsRouter = Router();

testsRouter.use(authenticate);

// Get pending tests for current user
testsRouter.get('/my-tests', async (req, res, next) => {
  try {
    const { userId, role } = req.user!;

    let siteIds: string[] | undefined;
    if (role === 'station_manager') {
      const userSites = await UserSite.findAll({
        where: { userId },
        attributes: ['siteId'],
      });
      siteIds = userSites.map((us) => us.siteId);
    }

    const where: Record<string, unknown> = {
      status: { [Op.in]: ['pending', 'overdue'] },
    };
    if (siteIds) {
      where.siteId = { [Op.in]: siteIds };
    }

    const tests = await TestAssignment.findAll({
      where,
      include: [
        { model: TestDefinition, as: 'testDefinition' },
        { model: Site, as: 'site', attributes: ['id', 'name'] },
      ],
      order: [['status', 'ASC'], ['dueDate', 'ASC']],
    });

    res.json({ tests });
  } catch (error) {
    next(error);
  }
});

const completeTestSchema = z.object({
  controlDate: z.coerce.date(),
  isConform: z.boolean(),
  comment: z.string().optional(),
});

// Complete a test
testsRouter.post('/:id/complete', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { controlDate, isConform, comment } = completeTestSchema.parse(req.body);

    const assignment = await TestAssignment.findByPk(id, {
      include: [
        { model: TestDefinition, as: 'testDefinition' },
        { model: Site, as: 'site' },
      ],
    });

    if (!assignment) {
      throw new AppError(404, 'Test non trouvé');
    }

    if (assignment.status === 'completed_ok' || assignment.status === 'completed_nok') {
      throw new AppError(400, 'Ce test a déjà été réalisé');
    }

    if (controlDate < assignment.periodStart || controlDate > assignment.periodEnd) {
      throw new AppError(400, 'La date de contrôle doit être dans la période du test');
    }

    await assignment.update({
      status: isConform ? 'completed_ok' : 'completed_nok',
      completedAt: new Date(),
      completedBy: req.user!.userId,
      controlDate,
      isConform,
      comment: comment ?? null,
    });

    res.json({ test: assignment });
  } catch (error) {
    next(error);
  }
});

// Get test history for a site
testsRouter.get('/site/:siteId', async (req, res, next) => {
  try {
    const { siteId } = req.params;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Number(req.query.limit) || 20);

    const { rows: tests, count: total } = await TestAssignment.findAndCountAll({
      where: { siteId },
      include: [{ model: TestDefinition, as: 'testDefinition' }],
      order: [['dueDate', 'DESC']],
      offset: (page - 1) * limit,
      limit,
    });

    res.json({
      tests,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
});
