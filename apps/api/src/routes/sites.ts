import { Router } from 'express';
import { Site, Equipment, TestAssignment, TestDefinition, UserSite, User, Entity } from '../db/models/index.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { requireSiteAccess } from '../middleware/require-site-access.js';
import { dhycaSyncService } from '../services/dhyca-sync.js';

export const sitesRouter = Router();

sitesRouter.use(authenticate);

// List sites (filtered by user role)
sitesRouter.get('/', async (req, res, next) => {
  try {
    const { role, userId } = req.user!;

    let siteIds: string[] | undefined;
    if (role === 'station_manager') {
      const userSites = await UserSite.findAll({
        where: { userId },
        attributes: ['siteId'],
      });
      siteIds = userSites.map((us) => us.siteId);
    }

    const where = siteIds ? { id: siteIds } : {};

    const sites = await Site.findAll({
      where,
      include: [{ model: Entity, as: 'entity', attributes: ['id', 'name', 'slug'] }],
      order: [['name', 'ASC']],
    });

    res.json({ sites });
  } catch (error) {
    next(error);
  }
});

// Get site detail
sitesRouter.get('/:id', requireSiteAccess('id'), async (req, res, next) => {
  try {
    const site = await Site.findByPk(req.params.id as string, {
      include: [
        { model: Equipment, as: 'equipments' },
        {
          model: TestAssignment,
          as: 'testAssignments',
          include: [{ model: TestDefinition, as: 'testDefinition' }],
          order: [['dueDate', 'DESC']],
          limit: 50,
        },
        {
          model: User,
          as: 'users',
          attributes: ['id', 'name', 'email', 'role', 'isActive'],
          through: { attributes: ['role'] },
        },
      ],
    });

    if (!site) {
      res.status(404).json({ error: { message: 'Site non trouvé' } });
      return;
    }

    res.json({ site });
  } catch (error) {
    next(error);
  }
});

// Admin: trigger DHYCA sync
sitesRouter.post('/sync', authorize('icpe_admin', 'super_admin'), async (_req, res, next) => {
  try {
    const result = await dhycaSyncService.syncAll();
    res.json({ message: 'Synchronisation DHYCA terminée', ...result });
  } catch (error) {
    next(error);
  }
});
