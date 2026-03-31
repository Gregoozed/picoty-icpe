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

// ─── CSV Export ──────────────────────────────────────────────────────

const exportSchema = z.object({
  userId: z.string().uuid().optional(),
  action: z.string().max(50).optional(),
  entityType: z.string().max(50).optional(),
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional(),
});

function csvEscape(value: string): string {
  if (value.includes(';') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

auditRouter.get('/export', async (req, res, next) => {
  try {
    const { userId, action, entityType, from, to } = exportSchema.parse(req.query);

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

    const logs = await AuditLog.findAll({
      where,
      include: [{ model: User, as: 'user', attributes: ['id', 'name', 'email'] }],
      order: [['createdAt', 'DESC']],
      limit: 10000,
    });

    const header = 'Date;Utilisateur;Email;Action;Type entité;ID entité;Détails;IP';
    const rows = logs.map((log) => {
      const l = log.toJSON() as AuditLog & { user?: { name: string; email: string } };
      const date = new Date(l.createdAt).toLocaleString('fr-FR', { timeZone: 'Europe/Paris' });
      const details = l.details ? Object.entries(l.details).map(([k, v]) => `${k}: ${v}`).join(', ') : '';
      return [
        date,
        l.user?.name ?? '',
        l.user?.email ?? '',
        l.action,
        l.entityType,
        l.entityId ?? '',
        csvEscape(details),
        l.ipAddress ?? '',
      ].join(';');
    });

    const csv = '\uFEFF' + header + '\n' + rows.join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="audit-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(csv);
  } catch (error) {
    next(error);
  }
});
