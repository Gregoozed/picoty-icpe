import { Router } from 'express';
import { z } from 'zod';
import { Op } from 'sequelize';
import { User, Site, UserGroup, UserUserGroup } from '../db/models/index.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { AppError } from '../middleware/error-handler.js';
import { sequelize } from '../db/index.js';

export const usersRouter = Router();

usersRouter.use(authenticate);
usersRouter.use(authorize('icpe_admin', 'super_admin'));

// ─── List all available groups ──────────────────────────────────────
usersRouter.get('/groups', async (_req, res, next) => {
  try {
    const groups = await UserGroup.findAll({
      order: [['label', 'ASC']],
    });
    res.json({ groups });
  } catch (error) {
    next(error);
  }
});

// ─── List all users with groups ─────────────────────────────────────
usersRouter.get('/', async (req, res, next) => {
  try {
    const search = req.query.search as string | undefined;

    const where: Record<string, unknown> = {};
    if (search) {
      where[Op.or as unknown as string] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const users = await User.findAll({
      where,
      attributes: ['id', 'email', 'name', 'role', 'isActive', 'lastLogin'],
      include: [
        { model: UserGroup, as: 'groups', attributes: ['id', 'slug', 'label'], through: { attributes: [] } },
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
      attributes: ['id', 'email', 'name', 'role', 'isActive', 'lastLogin', 'createdAt'],
      include: [
        { model: UserGroup, as: 'groups', attributes: ['id', 'slug', 'label'], through: { attributes: [] } },
        { model: Site, as: 'sites', attributes: ['id', 'name', 'region'], through: { attributes: [] } },
      ],
    });

    if (!user) throw new AppError(404, 'Utilisateur non trouve');
    res.json({ user });
  } catch (error) {
    next(error);
  }
});

// ─── Set groups for a user ──────────────────────────────────────────
const setGroupsSchema = z.object({
  groupIds: z.array(z.string().uuid()),
});

usersRouter.put('/:id/groups', async (req, res, next) => {
  try {
    const userId = req.params.id as string;
    const { groupIds } = setGroupsSchema.parse(req.body);

    const user = await User.findByPk(userId);
    if (!user) throw new AppError(404, 'Utilisateur non trouve');

    await sequelize.transaction(async (tx) => {
      await UserUserGroup.destroy({ where: { userId }, transaction: tx });

      if (groupIds.length > 0) {
        await UserUserGroup.bulkCreate(
          groupIds.map((groupId) => ({ userId, groupId })),
          { transaction: tx },
        );
      }
    });

    // Return updated user with groups
    const updated = await User.findByPk(userId, {
      attributes: ['id', 'email', 'name', 'role', 'isActive'],
      include: [
        { model: UserGroup, as: 'groups', attributes: ['id', 'slug', 'label'], through: { attributes: [] } },
      ],
    });

    res.json({ user: updated });
  } catch (error) {
    next(error);
  }
});
