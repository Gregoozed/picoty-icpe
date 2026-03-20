import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { authenticate, authorize } from '../middleware/auth.js';

export const sitesRouter = Router();

sitesRouter.use(authenticate);

// List sites (filtered by user role)
sitesRouter.get('/', async (req, res) => {
  const { role, userId } = req.user!;

  const where = role === 'station_manager'
    ? { users: { some: { userId } } }
    : {};

  const sites = await prisma.site.findMany({
    where,
    include: {
      _count: {
        select: { testAssignments: true, equipments: true },
      },
    },
    orderBy: { name: 'asc' },
  });

  res.json({ sites });
});

// Get site detail
sitesRouter.get('/:id', async (req, res) => {
  const site = await prisma.site.findUnique({
    where: { id: req.params.id },
    include: {
      equipments: true,
      testAssignments: {
        include: { testDefinition: true },
        orderBy: { dueDate: 'desc' },
        take: 50,
      },
    },
  });

  if (!site) {
    res.status(404).json({ error: { message: 'Site non trouvé' } });
    return;
  }

  res.json({ site });
});

// Admin: trigger DHYCA sync
sitesRouter.post('/sync', authorize('icpe_admin', 'super_admin'), async (_req, res) => {
  // TODO: Implement DHYCA sync service
  res.json({ message: 'Synchronisation DHYCA déclenchée', status: 'pending' });
});
