import { Router } from 'express';
import { z } from 'zod';
import { Op } from 'sequelize';
import { Site, TestDefinition, User, UserSite, Entity } from '../db/models/index.js';
import { authenticate } from '../middleware/auth.js';

export const searchRouter = Router();

searchRouter.use(authenticate);

const querySchema = z.object({
  q: z.string().min(2).max(100),
});

searchRouter.get('/', async (req, res, next) => {
  try {
    const { q } = querySchema.parse(req.query);
    const { role, userId } = req.user!;
    const isAdmin = role === 'icpe_admin' || role === 'super_admin';
    const like = `%${q}%`;

    // Sites — station_managers only see their own
    let siteWhere: Record<string, unknown> = {
      [Op.or]: [{ name: { [Op.like]: like } }, { address: { [Op.like]: like } }],
    };
    if (!isAdmin) {
      const userSites = await UserSite.findAll({ where: { userId }, attributes: ['siteId'] });
      siteWhere.id = { [Op.in]: userSites.map((us) => us.siteId) };
    }

    const sites = await Site.findAll({
      where: siteWhere,
      attributes: ['id', 'name', 'address', 'region'],
      include: [{ model: Entity, as: 'entity', attributes: ['id', 'name'] }],
      limit: 5,
    });

    // Test definitions
    const testDefinitions = await TestDefinition.findAll({
      where: { name: { [Op.like]: like } },
      attributes: ['id', 'name', 'frequency'],
      limit: 5,
    });

    // Users — admin only
    let users: { id: string; name: string; email: string; role: string }[] = [];
    if (isAdmin) {
      const userResults = await User.findAll({
        where: {
          [Op.or]: [{ name: { [Op.like]: like } }, { email: { [Op.like]: like } }],
        },
        attributes: ['id', 'name', 'email', 'role'],
        limit: 5,
      });
      users = userResults.map((u) => u.toJSON() as { id: string; name: string; email: string; role: string });
    }

    res.json({
      sites: sites.map((s) => s.toJSON()),
      testDefinitions: testDefinitions.map((t) => t.toJSON()),
      users,
    });
  } catch (error) {
    next(error);
  }
});
