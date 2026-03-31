import { Router } from 'express';
import { z } from 'zod';
import { Op } from 'sequelize';
import { SupplyRequest, Site, User, UserSite } from '../db/models/index.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { AppError } from '../middleware/error-handler.js';
import { auditService } from '../services/audit.js';
import { FUEL_PRODUCTS } from '@picoty-icpe/shared';

export const supplyRouter = Router();

supplyRouter.use(authenticate);

// ─── List supply requests ───────────────────────────────────────────

const listSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['pending', 'processed']).optional(),
  siteId: z.string().uuid().optional(),
});

supplyRouter.get('/', async (req, res, next) => {
  try {
    const { page, limit, status, siteId } = listSchema.parse(req.query);
    const { role, userId } = req.user!;

    const where: Record<string, unknown> = {};
    if (status) where.status = status;

    if (role === 'station_manager') {
      const userSites = await UserSite.findAll({ where: { userId }, attributes: ['siteId'] });
      const allowedIds = userSites.map((us) => us.siteId);
      where.siteId = siteId && allowedIds.includes(siteId) ? siteId : { [Op.in]: allowedIds };
    } else if (siteId) {
      where.siteId = siteId;
    }

    const { rows: requests, count: total } = await SupplyRequest.findAndCountAll({
      where,
      include: [
        { model: Site, as: 'site', attributes: ['id', 'name'] },
        { model: User, as: 'user', attributes: ['id', 'name', 'email'] },
      ],
      order: [['createdAt', 'DESC']],
      limit,
      offset: (page - 1) * limit,
    });

    res.json({ requests, total, page, limit });
  } catch (error) {
    next(error);
  }
});

// ─── Create supply request ──────────────────────────────────────────

const createSchema = z.object({
  siteId: z.string().uuid(),
  product: z.enum(FUEL_PRODUCTS as unknown as [string, ...string[]]),
  quantity: z.number().int().min(1).max(999999),
  requestedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().max(500).optional(),
});

supplyRouter.post('/', async (req, res, next) => {
  try {
    const data = createSchema.parse(req.body);
    const { userId } = req.user!;

    // Verify user has access to this site
    const userSite = await UserSite.findOne({ where: { userId, siteId: data.siteId } });
    if (!userSite) throw new AppError(403, 'Accès refusé à ce site');

    const request = await SupplyRequest.create({
      ...data,
      userId,
      notes: data.notes ?? null,
    });

    // Reload with associations
    const full = await SupplyRequest.findByPk(request.id, {
      include: [
        { model: Site, as: 'site', attributes: ['id', 'name'] },
        { model: User, as: 'user', attributes: ['id', 'name', 'email'] },
      ],
    });

    auditService.log({
      userId,
      action: 'supply_requested',
      entityType: 'SupplyRequest',
      entityId: request.id,
      details: { product: data.product, quantity: data.quantity, siteId: data.siteId },
      ipAddress: String(req.ip),
    });

    res.status(201).json({ request: full });
  } catch (error) {
    next(error);
  }
});

// ─── Mark as processed (admin only) ────────────────────────────────

supplyRouter.patch('/:id', authorize('icpe_admin', 'super_admin'), async (req, res, next) => {
  try {
    const id = req.params.id as string;

    const request = await SupplyRequest.findByPk(id);
    if (!request) throw new AppError(404, 'Demande introuvable');
    if (request.status === 'processed') throw new AppError(400, 'Demande déjà traitée');

    await request.update({
      status: 'processed',
      processedAt: new Date(),
      processedBy: req.user!.userId,
    });

    const full = await SupplyRequest.findByPk(id, {
      include: [
        { model: Site, as: 'site', attributes: ['id', 'name'] },
        { model: User, as: 'user', attributes: ['id', 'name', 'email'] },
      ],
    });

    auditService.log({
      userId: req.user!.userId,
      action: 'supply_processed',
      entityType: 'SupplyRequest',
      entityId: id,
      details: { product: request.product, quantity: request.quantity },
      ipAddress: String(req.ip),
    });

    res.json({ request: full });
  } catch (error) {
    next(error);
  }
});
