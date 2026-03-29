import { Router } from 'express';
import { Op, fn, col, literal } from 'sequelize';
import { Site, TestAssignment, TestDefinition, Entity, Document, DocumentSlot } from '../db/models/index.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { parsePeriodToDate } from '../lib/dates.js';

export const conformityRouter = Router();

conformityRouter.use(authenticate);
conformityRouter.use(authorize('icpe_admin', 'super_admin'));

// Dashboard de conformité global
conformityRouter.get('/dashboard', async (req, res, next) => {
  try {
    const period = req.query.period as string | undefined; // 7d, 30d, 3m, 6m, 12m

    const sites = await Site.findAll({
      attributes: ['id', 'name', 'region', 'entityId'],
      include: [{ model: Entity, as: 'entity', attributes: ['id', 'name', 'slug'] }],
      order: [['name', 'ASC']],
    });

    const assignmentWhere: Record<string, unknown> = { archivedAt: { [Op.is]: null } };
    if (period && period !== 'all') {
      const since = parsePeriodToDate(period);
      if (since) assignmentWhere.dueDate = { [Op.gte]: since };
    }

    const stats = await TestAssignment.findAll({
      attributes: [
        'siteId',
        'status',
        [fn('COUNT', col('id')), 'count'],
      ],
      where: assignmentWhere,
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
        entity: site.get('entity') ?? null,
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

    // VP expiration counts
    const now = new Date();
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

    const [vpExpiringCount, vpExpiredCount] = await Promise.all([
      Document.count({
        where: { expiresAt: { [Op.between]: [now, thirtyDaysFromNow] } },
        include: [{ model: DocumentSlot, as: 'slot', where: { slotType: 'vp' }, attributes: [] }],
      }),
      Document.count({
        where: { expiresAt: { [Op.lt]: now } },
        include: [{ model: DocumentSlot, as: 'slot', where: { slotType: 'vp' }, attributes: [] }],
      }),
    ]);

    res.json({
      kpis: {
        totalSites: sites.length,
        totalTests,
        completedCount: totalOk + totalNok,
        conformityRate: totalTests > 0 ? Math.round((totalOk / totalTests) * 100) : 0,
        overdueCount: totalOverdue,
        nonConformCount: totalNok,
        vpExpiringCount,
        vpExpiredCount,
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

    const entityId = req.query.entityId as string | undefined;
    const siteId = req.query.siteId as string | undefined;

    // Build site filter if needed
    let siteIds: string[] | undefined;
    if (siteId) {
      siteIds = [siteId];
    } else if (entityId) {
      const entitySites = await Site.findAll({ where: { entityId }, attributes: ['id'], raw: true });
      siteIds = entitySites.map((s) => (s as { id: string }).id);
      if (siteIds.length === 0) {
        res.json({ chartData: [] });
        return;
      }
    }

    const assignmentWhere: Record<string, unknown> = {
      dueDate: { [Op.gte]: since },
    };
    if (siteIds) assignmentWhere.siteId = { [Op.in]: siteIds };

    // Completion rate over time
    const totalByMonth = await TestAssignment.findAll({
      attributes: [
        [fn('DATE_FORMAT', col('dueDate'), '%Y-%m'), 'month'],
        'status',
        [fn('COUNT', col('id')), 'count'],
      ],
      where: assignmentWhere,
      group: [fn('DATE_FORMAT', col('dueDate'), '%Y-%m'), 'status'],
      order: [[fn('DATE_FORMAT', col('dueDate'), '%Y-%m'), 'ASC']],
      raw: true,
    }) as unknown as Array<{ month: string; status: string; count: number }>;

    // Build monthly data
    const monthlyMap = new Map<string, { completed: number; total: number; ok: number; nok: number; overdue: number; pending: number }>();
    for (const row of totalByMonth) {
      if (!monthlyMap.has(row.month)) monthlyMap.set(row.month, { completed: 0, total: 0, ok: 0, nok: 0, overdue: 0, pending: 0 });
      const entry = monthlyMap.get(row.month)!;
      entry.total += Number(row.count);
      if (row.status === 'completed_ok') { entry.completed += Number(row.count); entry.ok += Number(row.count); }
      else if (row.status === 'completed_nok') { entry.completed += Number(row.count); entry.nok += Number(row.count); }
      else if (row.status === 'overdue') { entry.overdue += Number(row.count); }
      else if (row.status === 'pending') { entry.pending += Number(row.count); }
    }

    const chartData = Array.from(monthlyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, data]) => ({
        month,
        completed: data.completed,
        total: data.total,
        ok: data.ok,
        nok: data.nok,
        overdue: data.overdue,
        pending: data.pending,
      }));

    res.json({ chartData });
  } catch (error) {
    next(error);
  }
});

// Monthly report — tests grouped by entity → site for a given month
conformityRouter.get('/monthly-report', async (req, res, next) => {
  try {
    const month = (req.query.month as string) || new Date().toISOString().slice(0, 7); // "2026-03"
    const entityId = req.query.entityId as string | undefined;

    const [year, mon] = month.split('-').map(Number);
    const from = new Date(year!, mon! - 1, 1);
    const to = new Date(year!, mon!, 1); // first day of next month

    const siteWhere: Record<string, unknown> = {};
    if (entityId) siteWhere.entityId = entityId;

    const sites = await Site.findAll({
      attributes: ['id', 'name', 'region', 'entityId'],
      where: siteWhere,
      include: [{ model: Entity, as: 'entity', attributes: ['id', 'name', 'slug'] }],
      order: [['name', 'ASC']],
    });

    const siteIds = sites.map((s) => s.id);

    const assignments = await TestAssignment.findAll({
      attributes: ['siteId', 'status'],
      where: {
        siteId: { [Op.in]: siteIds },
        dueDate: { [Op.gte]: from, [Op.lt]: to },
        archivedAt: { [Op.is]: null },
      },
      raw: true,
    }) as unknown as Array<{ siteId: string; status: string }>;

    // Aggregate per site
    const siteMap = new Map<string, { planned: number; done: number; ok: number; nok: number; overdue: number; pending: number }>();
    for (const a of assignments) {
      if (!siteMap.has(a.siteId)) siteMap.set(a.siteId, { planned: 0, done: 0, ok: 0, nok: 0, overdue: 0, pending: 0 });
      const e = siteMap.get(a.siteId)!;
      e.planned++;
      if (a.status === 'completed_ok') { e.done++; e.ok++; }
      else if (a.status === 'completed_nok') { e.done++; e.nok++; }
      else if (a.status === 'overdue') e.overdue++;
      else if (a.status === 'pending') e.pending++;
    }

    // Group by entity
    const entityMap = new Map<string, { entity: { id: string; name: string; slug: string } | null; sites: Array<{ id: string; name: string; region: string | null; planned: number; done: number; ok: number; nok: number; overdue: number; pending: number }> }>();
    for (const site of sites) {
      const ent = site.get('entity') as { id: string; name: string; slug: string } | undefined;
      const key = ent?.id ?? 'none';
      if (!entityMap.has(key)) entityMap.set(key, { entity: ent ?? null, sites: [] });
      const stats = siteMap.get(site.id) ?? { planned: 0, done: 0, ok: 0, nok: 0, overdue: 0, pending: 0 };
      entityMap.get(key)!.sites.push({
        id: site.id,
        name: site.name,
        region: site.region,
        ...stats,
      });
    }

    const report = Array.from(entityMap.values());

    res.json({ month, report });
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
