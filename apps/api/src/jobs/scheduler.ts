import cron from 'node-cron';
import { testEngine } from '../services/test-engine.js';
import { dhycaSyncService } from '../services/dhyca-sync.js';
import { notificationService } from '../services/notification.js';
import { Site } from '../db/models/index.js';
import { logger } from '../lib/logger.js';

export function startScheduler() {
  // Every day at 6:00 — mark overdue tests
  cron.schedule('0 6 * * *', async () => {
    logger.info('[CRON] Marking overdue tests...');
    await testEngine.markOverdueTests();
  });

  // Every day at 6:30 — DHYCA sync
  cron.schedule('30 6 * * *', async () => {
    logger.info('[CRON] Running DHYCA sync...');
    try {
      await dhycaSyncService.syncAll();
    } catch (error) {
      logger.error('[CRON] DHYCA sync failed', { error });
    }
  });

  // Every Monday at 1:00 — generate weekly test assignments for all sites
  cron.schedule('0 1 * * 1', async () => {
    logger.info('[CRON] Generating weekly test assignments...');
    const sites = await Site.findAll({ attributes: ['id'] });
    let total = 0;
    for (const site of sites) {
      total += await testEngine.generateAssignments(site.id);
    }
    logger.info(`[CRON] Generated ${total} test assignments`);
  });

  // 1st of each month at 1:00 — generate monthly test assignments
  cron.schedule('0 1 1 * *', async () => {
    logger.info('[CRON] Generating monthly test assignments...');
    const sites = await Site.findAll({ attributes: ['id'] });
    let total = 0;
    for (const site of sites) {
      total += await testEngine.generateAssignments(site.id);
    }
    logger.info(`[CRON] Generated ${total} monthly assignments`);
  });

  // Every day at 7:00 — create due-soon reminders (tests due within 3 days)
  cron.schedule('0 7 * * *', async () => {
    logger.info('[CRON] Creating due-soon reminders...');
    await notificationService.createDueSoonReminders();
  });

  // Every day at 7:15 — check VP document expirations
  cron.schedule('15 7 * * *', async () => {
    logger.info('[CRON] Checking VP document expirations...');
    try {
      await notificationService.createVpExpiringSoonReminders();
      await notificationService.createVpExpiredReminders();
    } catch (error) {
      logger.error('[CRON] VP expiration check failed', { error });
    }
  });

  // Every day at 8:00 — create overdue reminders + send all pending notifications
  cron.schedule('0 8 * * *', async () => {
    logger.info('[CRON] Sending overdue reminders...');
    await notificationService.createOverdueReminders();
    await notificationService.sendPendingNotifications();
  });

  logger.info('Scheduler started');
}
