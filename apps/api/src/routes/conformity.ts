import { Router } from 'express';
import { Op, fn, col, literal } from 'sequelize';
import { Site, TestAssignment, TestDefinition } from '../db/models/index.js';
import { authenticate, authorize } from '../middleware/auth.js';

export const conformityRouter = Router();

conformityRouter.use(authenticate);
conformityRouter.use(authorize('icpe_admin', 'super_admin'));

// Dashboard de conformité global
conformityRouter.get('/dashboard', async (_req, res, next) => {
  try {
    const sites = await Site.findAll({
      attributes: ['id', 'name', 'region'],
      order: [['name', 'ASC']],
    });

    const stats = await TestAssignment.findAll({
      attributes: [
        'siteId',
        'status',
        [fn('COUNT', col('id')), 'count'],
      ],
      group: ['siteId', 'status'],
      raw: true,
    }) as unknown as Array<{ siteId: string; status: string; count: number }>;

    // Build per-site conformity map
    const siteStats = new Map<string, { total: number; ok: number; nok: number; pending: number; overdue: number }>();
    for (const s of stats) {
      if (!siteStats.has(s.siteId)) {
        siteStats.set(s.siteId, { total: 0, ok: 0, nok: 0, pending: 0, overdue: 0 });
      }
      const entry = siteStats.get(s.siteId)!;
      const count = Number(s.count);
      entry.total += count;
      if (s.status === 'completed_ok') entry.ok += count;
      if (s.status === 'completed_nok') entry.nok += count;
      if (s.status === 'pending') entry.pending += count;
      if (s.status === 'overdue') entry.overdue += count;
    }

    const dashboard = sites.map((site) => {
      const s = siteStats.get(site.id) ?? { total: 0, ok: 0, nok: 0, pending: 0, overdue: 0 };
      const conformityRate = s.total > 0
        ? Math.round((s.ok / s.total) * 100)
        : 0;

      let globalStatus: 'ok' | 'nok' | 'pending';
      if (s.nok > 0 || s.overdue > 0) globalStatus = 'nok';
      else if (s.pending > 0) globalStatus = 'pending';
      else globalStatus = 'ok';

      return {
        id: site.id,
        name: site.name,
        region: site.region,
        globalStatus,
        conformityRate,
        stats: s,
      };
    });

    // Global KPIs
    const totalTests = stats.reduce((acc, s) => acc + Number(s.count), 0);
    const totalOk = stats.filter((s) => s.status === 'completed_ok').reduce((acc, s) => acc + Number(s.count), 0);
    const totalOverdue = stats.filter((s) => s.status === 'overdue').reduce((acc, s) => acc + Number(s.count), 0);
    const totalNok = stats.filter((s) => s.status === 'completed_nok').reduce((acc, s) => acc + Number(s.count), 0);

    res.json({
      kpis: {
        totalSites: sites.length,
        totalTests,
        conformityRate: totalTests > 0 ? Math.round((totalOk / totalTests) * 100) : 0,
        overdueCount: totalOverdue,
        nonConformCount: totalNok,
      },
      sites: dashboard,
    });
  } catch (error) {
    next(error);
  }
});

// Stats for chart — completed tests grouped by week over last 12 months
conformityRouter.get('/stats', async (req, res, next) => {
  try {
    const monthsBack = Math.min(24, Number(req.query.months) || 12);
    const since = new Date();
    since.setMonth(since.getMonth() - monthsBack);
    since.setDate(1);
    since.setHours(0, 0, 0, 0);

    const completed = await TestAssignment.findAll({
      attributes: [
        [fn('DATE_FORMAT', col('completedAt'), '%Y-%m'), 'month'],
        [fn('COUNT', col('id')), 'count'],
      ],
      where: {
        completedAt: { [Op.gte]: since },
        status: { [Op.in]: ['completed_ok', 'completed_nok'] },
      },
      group: [fn('DATE_FORMAT', col('completedAt'), '%Y-%m')],
      order: [[fn('DATE_FORMAT', col('completedAt'), '%Y-%m'), 'ASC']],
      raw: true,
    }) as unknown as Array<{ month: string; count: number }>;

    // Completion rate over time
    const totalByMonth = await TestAssignment.findAll({
      attributes: [
        [fn('DATE_FORMAT', col('dueDate'), '%Y-%m'), 'month'],
        'status',
        [fn('COUNT', col('id')), 'count'],
      ],
      where: {
        dueDate: { [Op.gte]: since },
      },
      group: [fn('DATE_FORMAT', col('dueDate'), '%Y-%m'), 'status'],
      order: [[fn('DATE_FORMAT', col('dueDate'), '%Y-%m'), 'ASC']],
      raw: true,
    }) as unknown as Array<{ month: string; status: string; count: number }>;

    // Build monthly data
    const monthlyMap = new Map<string, { completed: number; total: number }>();
    for (const row of totalByMonth) {
      if (!monthlyMap.has(row.month)) monthlyMap.set(row.month, { completed: 0, total: 0 });
      const entry = monthlyMap.get(row.month)!;
      entry.total += Number(row.count);
      if (row.status === 'completed_ok' || row.status === 'completed_nok') {
        entry.completed += Number(row.count);
      }
    }

    const chartData = Array.from(monthlyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, data]) => ({
        month,
        completed: data.completed,
        total: data.total,
      }));

    res.json({ chartData });
  } catch (error) {
    next(error);
  }
});

// Détail conformité pour un site
conformityRouter.get('/site/:siteId', async (req, res, next) => {
  try {
    const { siteId } = req.params;

    const site = await Site.findByPk(siteId, {
      attributes: ['id', 'name', 'region', 'operatingMode', 'energyTypes'],
    });

    if (!site) {
      res.status(404).json({ error: { message: 'Site non trouvé' } });
      return;
    }

    const tests = await TestAssignment.findAll({
      where: { siteId },
      include: [{ model: TestDefinition, as: 'testDefinition' }],
      order: [['dueDate', 'DESC']],
    });

    res.json({ site, tests });
  } catch (error) {
    next(error);
  }
});
