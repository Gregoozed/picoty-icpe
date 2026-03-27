'use strict';

const crypto = require('crypto');

function uuid() {
  return crypto.randomUUID();
}

/**
 * Seed 100 realistic test assignments spread across the last 6 months.
 * Distribution: ~55% completed_ok, ~15% completed_nok, ~15% pending, ~10% overdue, ~5% archived (replays)
 */
module.exports = {
  async up(queryInterface) {
    // Get all sites
    const [sites] = await queryInterface.sequelize.query(`SELECT id FROM Sites ORDER BY name`);
    // Get all test definitions
    const [defs] = await queryInterface.sequelize.query(`SELECT id, frequency FROM TestDefinitions WHERE isActive = 1`);
    // Get station_manager users for completedBy
    const [managers] = await queryInterface.sequelize.query(
      `SELECT u.id, us.siteId FROM Users u JOIN UserSites us ON u.id = us.userId WHERE u.role = 'station_manager' LIMIT 50`
    );

    if (sites.length === 0 || defs.length === 0) return;

    const managerBySite = {};
    for (const m of managers) {
      if (!managerBySite[m.siteId]) managerBySite[m.siteId] = m.id;
    }

    const now = new Date();
    const rows = [];

    // Helper: get period bounds for a frequency and reference date
    function getPeriod(frequency, refDate) {
      const d = new Date(refDate);
      let start, end;
      if (frequency === 'weekly') {
        const day = d.getDay();
        start = new Date(d);
        start.setDate(d.getDate() - (day === 0 ? 6 : day - 1)); // Monday
        end = new Date(start);
        end.setDate(start.getDate() + 6); // Sunday
      } else if (frequency === 'monthly') {
        start = new Date(d.getFullYear(), d.getMonth(), 1);
        end = new Date(d.getFullYear(), d.getMonth() + 1, 0); // last day
      } else if (frequency === 'quarterly') {
        const q = Math.floor(d.getMonth() / 3);
        start = new Date(d.getFullYear(), q * 3, 1);
        end = new Date(d.getFullYear(), q * 3 + 3, 0);
      } else {
        // annual
        start = new Date(d.getFullYear(), 0, 1);
        end = new Date(d.getFullYear(), 11, 31);
      }
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 0);
      return { start, end };
    }

    // Generate 100 tests spread over 6 months
    for (let i = 0; i < 100; i++) {
      const site = sites[i % sites.length];
      const def = defs[i % defs.length];

      // Random date in the last 6 months
      const daysBack = Math.floor(Math.random() * 180);
      const refDate = new Date(now);
      refDate.setDate(refDate.getDate() - daysBack);

      const { start, end } = getPeriod(def.frequency, refDate);
      const dueDate = new Date(end);

      // Determine status based on realistic distribution
      const roll = Math.random();
      let status, completedAt, completedBy, controlDate, isConform;

      const managerId = managerBySite[site.id] || managers[0]?.id || null;

      if (daysBack < 7 && roll < 0.5) {
        // Recent tests: 50% still pending
        status = 'pending';
        completedAt = null;
        completedBy = null;
        controlDate = null;
        isConform = null;
      } else if (roll < 0.55) {
        // 55% completed OK
        status = 'completed_ok';
        const completionOffset = Math.floor(Math.random() * 5) + 1;
        completedAt = new Date(dueDate);
        completedAt.setDate(completedAt.getDate() - completionOffset);
        if (completedAt > now) completedAt = new Date(now.getTime() - 86400000);
        completedBy = managerId;
        controlDate = new Date(completedAt);
        controlDate.setDate(controlDate.getDate() - Math.floor(Math.random() * 3));
        isConform = true;
      } else if (roll < 0.70) {
        // 15% completed NOK
        status = 'completed_nok';
        const completionOffset = Math.floor(Math.random() * 5) + 1;
        completedAt = new Date(dueDate);
        completedAt.setDate(completedAt.getDate() - completionOffset);
        if (completedAt > now) completedAt = new Date(now.getTime() - 86400000);
        completedBy = managerId;
        controlDate = new Date(completedAt);
        controlDate.setDate(controlDate.getDate() - Math.floor(Math.random() * 3));
        isConform = false;
      } else if (roll < 0.85) {
        // 15% pending (for older ones too)
        status = 'pending';
        completedAt = null;
        completedBy = null;
        controlDate = null;
        isConform = null;
      } else {
        // 15% overdue
        status = 'overdue';
        completedAt = null;
        completedBy = null;
        controlDate = null;
        isConform = null;
      }

      // Don't mark future tests as overdue
      if (status === 'overdue' && dueDate > now) {
        status = 'pending';
      }
      // Don't mark past pending tests without changing them
      if (status === 'pending' && dueDate < now && daysBack > 14) {
        status = 'overdue';
      }

      const fmt = (d) => d ? d.toISOString().slice(0, 19).replace('T', ' ') : null;

      rows.push({
        id: uuid(),
        siteId: site.id,
        testDefinitionId: def.id,
        periodStart: fmt(start),
        periodEnd: fmt(end),
        dueDate: fmt(dueDate),
        status,
        completedAt: fmt(completedAt),
        completedBy,
        controlDate: fmt(controlDate),
        isConform,
        comment: status === 'completed_nok' ? 'Non-conformite constatee lors du controle' : null,
        createdAt: fmt(start),
        updatedAt: fmt(completedAt || start),
      });
    }

    // Insert in batches to avoid duplicate key issues — skip on conflict
    for (const row of rows) {
      try {
        await queryInterface.sequelize.query(
          `INSERT INTO TestAssignments (id, siteId, testDefinitionId, periodStart, periodEnd, dueDate, status, completedAt, completedBy, controlDate, isConform, comment, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          {
            replacements: [
              row.id, row.siteId, row.testDefinitionId,
              row.periodStart, row.periodEnd, row.dueDate,
              row.status, row.completedAt, row.completedBy,
              row.controlDate, row.isConform, row.comment,
              row.createdAt, row.updatedAt,
            ],
          }
        );
      } catch {
        // Skip duplicates (unique constraint)
      }
    }
  },

  async down(queryInterface) {
    // Remove tests created by this seed (those with createdAt before 2026-03-22)
    await queryInterface.sequelize.query(
      `DELETE FROM TestAssignments WHERE periodStart < '2026-03-22 00:00:00' AND archivedAt IS NULL`
    );
  },
};
