import { Op } from 'sequelize';
import nodemailer from 'nodemailer';
import { Notification, TestAssignment, TestDefinition, Site, User, UserSite, Document, DocumentSlot } from '../db/models/index.js';
import { emailTemplates } from './email-templates.js';
import { config } from '../lib/config.js';
import { logger } from '../lib/logger.js';

// Create SMTP transporter if configured
const transporter = config.smtp.host
  ? nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port ?? 587,
      secure: (config.smtp.port ?? 587) === 465,
      auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
    })
  : null;

async function getUserIdsForSite(siteId: string): Promise<string[]> {
  const rows = await UserSite.findAll({ where: { siteId }, attributes: ['userId'], raw: true });
  return rows.map((r) => r.userId);
}

export const notificationService = {
  /**
   * Create in-app + email notification for a user.
   */
  async createNotification(opts: {
    userId: string;
    type: string;
    subject: string;
    body: string;
    relatedId?: string;
  }): Promise<void> {
    await Notification.create({
      userId: opts.userId,
      type: opts.type,
      subject: opts.subject,
      body: opts.body,
      status: 'pending',
      relatedId: opts.relatedId ?? null,
    });
  },

  /**
   * Create reminders for tests due within 3 days.
   */
  async createDueSoonReminders(): Promise<number> {
    const threeDaysFromNow = new Date();
    threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);

    const dueSoon = await TestAssignment.findAll({
      where: {
        status: 'pending',
        dueDate: { [Op.lte]: threeDaysFromNow, [Op.gt]: new Date() },
      },
      include: [
        { model: TestDefinition, as: 'testDefinition' },
        { model: Site, as: 'site' },
      ],
    });

    let created = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (const test of dueSoon) {
      const site = test.get('site') as Site;
      const testDef = test.get('testDefinition') as TestDefinition;
      const dueDate = new Date(test.dueDate).toLocaleDateString('fr-FR');

      const userIds = await getUserIdsForSite(test.siteId);

      for (const userId of userIds) {
        const existing = await Notification.findOne({
          where: {
            userId,
            type: 'test_due_soon',
            relatedId: test.id,
            createdAt: { [Op.gte]: today },
          },
        });

        if (!existing) {
          const tpl = emailTemplates.testDueSoon(testDef.name, site.name, dueDate);
          await this.createNotification({
            userId,
            type: 'test_due_soon',
            subject: tpl.subject,
            body: tpl.html,
            relatedId: test.id,
          });
          created++;
        }
      }
    }

    logger.info(`Created ${created} due-soon reminders`);
    return created;
  },

  /**
   * Create reminders for overdue tests.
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
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (const test of overdueTests) {
      const site = test.get('site') as Site;
      const testDef = test.get('testDefinition') as TestDefinition;

      const userIds = await getUserIdsForSite(test.siteId);

      for (const userId of userIds) {
        const existing = await Notification.findOne({
          where: {
            userId,
            type: 'test_overdue',
            relatedId: test.id,
            createdAt: { [Op.gte]: today },
          },
        });

        if (!existing) {
          const tpl = emailTemplates.testOverdue(testDef.name, site.name);
          await this.createNotification({
            userId,
            type: 'test_overdue',
            subject: tpl.subject,
            body: tpl.html,
            relatedId: test.id,
          });
          created++;
        }
      }
    }

    logger.info(`Created ${created} overdue reminders`);
    return created;
  },

  /**
   * Notify admins when a test is completed.
   */
  async notifyTestCompleted(assignmentId: string, operatorName: string, isConform: boolean): Promise<void> {
    const assignment = await TestAssignment.findByPk(assignmentId, {
      include: [
        { model: TestDefinition, as: 'testDefinition' },
        { model: Site, as: 'site' },
      ],
    });
    if (!assignment) return;

    const site = assignment.get('site') as Site;
    const testDef = assignment.get('testDefinition') as TestDefinition;
    const tpl = emailTemplates.testCompleted(testDef.name, site.name, operatorName, isConform);

    // Notify all admins assigned to this site + global admins
    const siteUserIds = await getUserIdsForSite(assignment.siteId);
    const admins = await User.findAll({
      where: {
        [Op.or]: [
          { id: { [Op.in]: siteUserIds }, role: { [Op.in]: ['icpe_admin', 'super_admin'] } },
          { role: 'super_admin' },
        ],
        isActive: true,
      },
    });

    for (const admin of admins) {
      await this.createNotification({
        userId: admin.id,
        type: 'test_completed',
        subject: tpl.subject,
        body: tpl.html,
        relatedId: assignmentId,
      });
    }
  },

  /**
   * Alert admins when a test is non-conforme.
   */
  async notifyTestNonConform(assignmentId: string, operatorName: string, siteName: string): Promise<void> {
    const [admins, assignment] = await Promise.all([
      User.findAll({
        where: { role: { [Op.in]: ['icpe_admin', 'super_admin'] }, isActive: true },
      }),
      TestAssignment.findByPk(assignmentId, {
        include: [{ model: TestDefinition, as: 'testDefinition' }],
      }),
    ]);
    const testName = assignment ? (assignment.get('testDefinition') as TestDefinition).name : 'Test';
    const tpl = emailTemplates.testNonConform(testName, siteName, operatorName);

    for (const admin of admins) {
      await this.createNotification({
        userId: admin.id,
        type: 'test_non_conform',
        subject: tpl.subject,
        body: tpl.html,
        relatedId: assignmentId,
      });
    }
  },

  /**
   * Notify site users when admin requests test replay.
   */
  async notifyTestReplayRequested(assignmentId: string, reason: string, siteName: string, testName: string): Promise<void> {
    const assignment = await TestAssignment.findByPk(assignmentId);
    if (!assignment) return;

    const userIds = await getUserIdsForSite(assignment.siteId);
    const tpl = emailTemplates.testReplayRequested(testName, siteName, reason);

    for (const userId of userIds) {
      await this.createNotification({
        userId,
        type: 'test_replay_requested',
        subject: tpl.subject,
        body: tpl.html,
        relatedId: assignmentId,
      });
    }
  },

  /**
   * Send manual reminder to site users for an overdue test (admin action).
   */
  async sendManualReminder(assignmentId: string, adminName: string): Promise<number> {
    const assignment = await TestAssignment.findByPk(assignmentId, {
      include: [
        { model: TestDefinition, as: 'testDefinition' },
        { model: Site, as: 'site' },
      ],
    });
    if (!assignment) return 0;

    const site = assignment.get('site') as Site;
    const testDef = assignment.get('testDefinition') as TestDefinition;
    const dueDate = new Date(assignment.dueDate).toLocaleDateString('fr-FR');
    const tpl = emailTemplates.testReminderManual(testDef.name, site.name, dueDate, adminName);

    const userIds = await getUserIdsForSite(assignment.siteId);

    for (const userId of userIds) {
      await this.createNotification({
        userId,
        type: 'test_reminder_manual',
        subject: tpl.subject,
        body: tpl.html,
        relatedId: assignmentId,
      });
    }

    // Send immediately
    this.sendPendingNotifications().catch((err) => logger.warn('Failed to send pending notifications', { error: err }));

    logger.info(`Manual reminder sent for test ${assignmentId} to ${userIds.length} users by ${adminName}`);
    return userIds.length;
  },

  /**
   * Create reminders for VP documents expiring within 30 days.
   */
  async createVpExpiringSoonReminders(): Promise<number> {
    const now = new Date();
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

    const expiringDocs = await Document.findAll({
      where: {
        expiresAt: { [Op.between]: [now, thirtyDaysFromNow] },
      },
      include: [
        { model: DocumentSlot, as: 'slot', where: { slotType: 'vp' }, attributes: ['id', 'name'] },
        { model: Site, as: 'site', attributes: ['id', 'name'] },
      ],
    });

    let created = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (const doc of expiringDocs) {
      const site = doc.get('site') as Site;
      const expiresAt = new Date(doc.expiresAt!).toLocaleDateString('fr-FR');

      const userIds = await getUserIdsForSite(doc.siteId);
      const admins = await User.findAll({
        where: { role: 'super_admin', isActive: true },
        attributes: ['id'],
      });
      const allUserIds = [...new Set([...userIds, ...admins.map((a) => a.id)])];

      for (const userId of allUserIds) {
        const existing = await Notification.findOne({
          where: {
            userId,
            type: 'vp_expiring_soon',
            relatedId: doc.id,
            createdAt: { [Op.gte]: today },
          },
        });

        if (!existing) {
          const tpl = emailTemplates.vpExpiringSoon(doc.name, site.name, expiresAt);
          await this.createNotification({
            userId,
            type: 'vp_expiring_soon',
            subject: tpl.subject,
            body: tpl.html,
            relatedId: doc.id,
          });
          created++;
        }
      }
    }

    logger.info(`Created ${created} VP expiring-soon reminders`);
    return created;
  },

  /**
   * Create reminders for VP documents that have expired.
   */
  async createVpExpiredReminders(): Promise<number> {
    const now = new Date();

    const expiredDocs = await Document.findAll({
      where: {
        expiresAt: { [Op.lt]: now },
      },
      include: [
        { model: DocumentSlot, as: 'slot', where: { slotType: 'vp' }, attributes: ['id', 'name'] },
        { model: Site, as: 'site', attributes: ['id', 'name'] },
      ],
    });

    let created = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (const doc of expiredDocs) {
      const site = doc.get('site') as Site;
      const expiredAt = new Date(doc.expiresAt!).toLocaleDateString('fr-FR');

      const userIds = await getUserIdsForSite(doc.siteId);
      const admins = await User.findAll({
        where: { role: 'super_admin', isActive: true },
        attributes: ['id'],
      });
      const allUserIds = [...new Set([...userIds, ...admins.map((a) => a.id)])];

      for (const userId of allUserIds) {
        const existing = await Notification.findOne({
          where: {
            userId,
            type: 'vp_expired',
            relatedId: doc.id,
            createdAt: { [Op.gte]: today },
          },
        });

        if (!existing) {
          const tpl = emailTemplates.vpExpired(doc.name, site.name, expiredAt);
          await this.createNotification({
            userId,
            type: 'vp_expired',
            subject: tpl.subject,
            body: tpl.html,
            relatedId: doc.id,
          });
          created++;
        }
      }
    }

    logger.info(`Created ${created} VP expired reminders`);
    return created;
  },

  /**
   * Send pending email notifications via SMTP.
   */
  async sendPendingNotifications(): Promise<number> {
    const pending = await Notification.findAll({
      where: { status: 'pending' },
      limit: 50,
    });

    let sent = 0;

    for (const notif of pending) {
      try {
        if (transporter) {
          const user = await User.findByPk(notif.userId);
          if (user?.email) {
            await transporter.sendMail({
              from: config.smtp.from,
              to: user.email,
              subject: notif.subject,
              html: notif.body,
            });
          }
        } else {
          logger.info(`[EMAIL] To: user ${notif.userId} | Subject: ${notif.subject}`);
        }

        await notif.update({ status: 'sent', sentAt: new Date() });
        sent++;
      } catch (error) {
        await notif.update({
          status: notif.retryCount >= 3 ? 'failed' : 'pending',
          retryCount: notif.retryCount + 1,
        });
        logger.error(`Failed to send notification ${notif.id}`, { error });
      }
    }

    return sent;
  },
};
