import { Router } from 'express';
import { z } from 'zod';
import { Op } from 'sequelize';
import { User, Site, Entity } from '../db/models/index.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { AppError } from '../middleware/error-handler.js';
import { auditService } from '../services/audit.js';

export const usersRouter = Router();

usersRouter.use(authenticate);
usersRouter.use(authorize('icpe_admin', 'super_admin'));

// ─── List all available entities ─────────────────────────────────────
usersRouter.get('/entities', async (_req, res, next) => {
  try {
    const entities = await Entity.findAll({
      order: [['name', 'ASC']],
    });
    res.json({ entities });
  } catch (error) {
    next(error);
  }
});

// ─── List all users with entity ──────────────────────────────────────
usersRouter.get('/', async (req, res, next) => {
  try {
    const search = req.query.search as string | undefined;
    const entityId = req.query.entityId as string | undefined;

    const where: Record<string, unknown> = {};
    if (search) {
      where[Op.or as unknown as string] = [
        { name: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
      ];
    }
    if (entityId) {
      where.entityId = entityId;
    }

    const users = await User.findAll({
      where,
      attributes: ['id', 'email', 'name', 'role', 'isActive', 'lastLogin', 'entityId'],
      include: [
        { model: Entity, as: 'entity', attributes: ['id', 'name', 'slug'] },
        { model: Site, as: 'sites', attributes: ['id', 'name'], through: { attributes: [] } },
      ],
      order: [['name', 'ASC']],
    });

    res.json({ users });
  } catch (error) {
    next(error);
  }
});

// ─── Get user detail ────────────────────────────────────────────────
usersRouter.get('/:id', async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id as string, {
      attributes: ['id', 'email', 'name', 'role', 'isActive', 'lastLogin', 'createdAt', 'entityId'],
      include: [
        { model: Entity, as: 'entity', attributes: ['id', 'name', 'slug'] },
        { model: Site, as: 'sites', attributes: ['id', 'name', 'region'], through: { attributes: [] } },
      ],
    });

    if (!user) throw new AppError(404, 'Utilisateur non trouvé');
    res.json({ user });
  } catch (error) {
    next(error);
  }
});

// ─── Set entity for a user ──────────────────────────────────────────
const setEntitySchema = z.object({
  entityId: z.string().uuid().nullable(),
});

usersRouter.put('/:id/entity', async (req, res, next) => {
  try {
    const userId = req.params.id as string;
    const { entityId } = setEntitySchema.parse(req.body);

    const user = await User.findByPk(userId);
    if (!user) throw new AppError(404, 'Utilisateur non trouvé');

    if (entityId) {
      const entity = await Entity.findByPk(entityId);
      if (!entity) throw new AppError(404, 'Entité non trouvée');
    }

    await user.update({ entityId });

    auditService.log({
      userId: req.user!.userId,
      action: 'user_updated',
      entityType: 'User',
      entityId: userId,
      details: { field: 'entityId', entityId },
      ipAddress: req.ip,
    });

    const updated = await User.findByPk(userId, {
      attributes: ['id', 'email', 'name', 'role', 'isActive', 'entityId'],
      include: [
        { model: Entity, as: 'entity', attributes: ['id', 'name', 'slug'] },
      ],
    });

    res.json({ user: updated });
  } catch (error) {
    next(error);
  }
});
