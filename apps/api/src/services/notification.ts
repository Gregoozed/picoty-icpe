import { Op } from 'sequelize';
import nodemailer from 'nodemailer';
import { Notification, TestAssignment, TestDefinition, Site, User, UserSite } from '../db/models/index.js';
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

      const userSites = await UserSite.findAll({ where: { siteId: test.siteId } });

      for (const us of userSites) {
        const existing = await Notification.findOne({
          where: {
            userId: us.userId,
            type: 'test_due_soon',
            relatedId: test.id,
            createdAt: { [Op.gte]: today },
          },
        });

        if (!existing) {
          const tpl = emailTemplates.testDueSoon(testDef.name, site.name, dueDate);
          await this.createNotification({
            userId: us.userId,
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

      const userSites = await UserSite.findAll({ where: { siteId: test.siteId } });

      for (const us of userSites) {
        const existing = await Notification.findOne({
          where: {
            userId: us.userId,
            type: 'test_overdue',
            relatedId: test.id,
            createdAt: { [Op.gte]: today },
          },
        });

        if (!existing) {
          const tpl = emailTemplates.testOverdue(testDef.name, site.name);
          await this.createNotification({
            userId: us.userId,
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
    const userSites = await UserSite.findAll({ where: { siteId: assignment.siteId } });
    const siteUserIds = userSites.map((us) => us.userId);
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
