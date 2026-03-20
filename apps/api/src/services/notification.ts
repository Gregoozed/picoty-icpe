import { Op } from 'sequelize';
import { Notification, TestAssignment, TestDefinition, Site, User, UserSite } from '../db/models/index.js';
import { logger } from '../lib/logger.js';

/**
 * Service de notifications email.
 * Pour l'instant, les emails sont logués (pas d'envoi réel sans config SMTP).
 */
export const notificationService = {
  /**
   * Crée les notifications de rappel pour les tests en retard.
   */
  async createOverdueReminders(): Promise<number> {
    const overdueTests = await TestAssignment.findAll({
      where: { status: 'overdue' },
      include: [
        { model: TestDefinition, as: 'testDefinition' },
        { model: Site, as: 'site' },
      ],
    });

    let created = 0;

    for (const test of overdueTests) {
      const site = test.get('site') as Site;
      const testDef = test.get('testDefinition') as TestDefinition;

      // Find users assigned to this site
      const userSites = await UserSite.findAll({
        where: { siteId: test.siteId },
      });

      for (const us of userSites) {
        // Check if notification already sent today for this test
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const existing = await Notification.findOne({
          where: {
            userId: us.userId,
            type: 'weekly_reminder',
            createdAt: { [Op.gte]: today },
          },
        });

        if (!existing) {
          await Notification.create({
            userId: us.userId,
            type: 'weekly_reminder',
            subject: `Test en retard : ${testDef.name} — ${site.name}`,
            body: `Le test "${testDef.name}" pour le site ${site.name} est en retard. Veuillez le réaliser dès que possible.`,
            status: 'pending',
          });
          created++;
        }
      }
    }

    logger.info(`Created ${created} overdue reminders`);
    return created;
  },

  /**
   * "Envoie" les notifications en attente (log pour l'instant).
   */
  async sendPendingNotifications(): Promise<number> {
    const pending = await Notification.findAll({
      where: { status: 'pending' },
      limit: 50,
    });

    let sent = 0;

    for (const notif of pending) {
      try {
        // TODO: Replace with real email sending (Nodemailer)
        logger.info(`[EMAIL] To: user ${notif.userId} | Subject: ${notif.subject}`);

        await notif.update({
          status: 'sent',
          sentAt: new Date(),
        });
        sent++;
      } catch (error) {
        await notif.update({
          status: 'failed',
          retryCount: notif.retryCount + 1,
        });
        logger.error(`Failed to send notification ${notif.id}`, { error });
      }
    }

    return sent;
  },
};
