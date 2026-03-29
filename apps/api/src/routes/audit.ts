import { Router } from 'express';
import { z } from 'zod';
import { Op } from 'sequelize';
import { AuditLog, User } from '../db/models/index.js';
import { authenticate, authorize } from '../middleware/auth.js';

export const auditRouter = Router();

auditRouter.use(authenticate);
auditRouter.use(authorize('icpe_admin', 'super_admin'));

const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  userId: z.string().uuid().optional(),
  action: z.string().max(50).optional(),
  entityType: z.string().max(50).optional(),
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional(),
});

auditRouter.get('/', async (req, res, next) => {
  try {
    const { page, limit, userId, action, entityType, from, to } = querySchema.parse(req.query);

    const where: Record<string, unknown> = {};
    if (userId) where.userId = userId;
    if (action) where.action = action;
    if (entityType) where.entityType = entityType;
    if (from || to) {
      const dateFilter: Record<symbol, Date> = {};
      if (from) dateFilter[Op.gte as unknown as symbol] = new Date(from);
      if (to) dateFilter[Op.lte as unknown as symbol] = new Date(to);
      where.createdAt = dateFilter;
    }

    const { rows: logs, count: total } = await AuditLog.findAndCountAll({
      where,
      include: [{ model: User, as: 'user', attributes: ['id', 'name', 'email'] }],
      order: [['createdAt', 'DESC']],
      limit,
      offset: (page - 1) * limit,
    });

    res.json({ logs, total, page, limit });
  } catch (error) {
    next(error);
  }
});
