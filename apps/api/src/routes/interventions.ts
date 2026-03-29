import { Router } from 'express';
import { z } from 'zod';
import nodemailer from 'nodemailer';
import fs from 'fs';
import { authenticate } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { Site, User } from '../db/models/index.js';
import { emailTemplates, escapeHtml } from '../services/email-templates.js';
import { config } from '../lib/config.js';
import { logger } from '../lib/logger.js';
import { AppError } from '../middleware/error-handler.js';
import { auditService } from '../services/audit.js';

export const interventionsRouter = Router();

interventionsRouter.use(authenticate);

const transporter = config.smtp.host
  ? nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port ?? 587,
      secure: (config.smtp.port ?? 587) === 465,
      auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
    })
  : null;

const requestSchema = z.object({
  siteId: z.string().uuid(),
  urgency: z.enum(['urgente', 'sous_48h', 'planifiable']),
  equipmentArea: z.string().min(1),
  description: z.string().min(20),
  preferredDate: z.preprocess((v) => (v === '' ? undefined : v), z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()),
  contactName: z.string().min(1),
  contactPhone: z.string().min(6),
});

interventionsRouter.post('/request', upload.array('files', 5), async (req, res, next) => {
  const files = (req.files as Express.Multer.File[]) ?? [];
  try {
    const parsed = requestSchema.safeParse(req.body);
    if (!parsed.success) {
      throw parsed.error;
    }

    const { siteId, urgency, equipmentArea, description, preferredDate, contactName, contactPhone } = parsed.data;

    const site = await Site.findByPk(siteId, { attributes: ['id', 'name', 'address'] });
    if (!site) throw new AppError(404, 'Site introuvable');

    const user = await User.findByPk(req.user!.userId, { attributes: ['name', 'email'] });
    if (!user) throw new AppError(401, 'Utilisateur introuvable');

    const email = emailTemplates.interventionRequest({
      siteName: escapeHtml(site.name),
      siteAddress: site.address ? escapeHtml(site.address) : null,
      urgency,
      equipmentArea: escapeHtml(equipmentArea),
      description: escapeHtml(description),
      preferredDate: preferredDate ?? null,
      contactName: escapeHtml(contactName),
      contactPhone: escapeHtml(contactPhone),
      requesterName: escapeHtml(user.name),
      requesterEmail: escapeHtml(user.email),
      fileCount: files.length,
    });

    const attachments = files.map((f) => ({
      filename: f.originalname,
      path: f.path,
    }));

    const recipient = config.interventionEmail ?? config.smtp.from;

    if (transporter) {
      await transporter.sendMail({
        from: config.smtp.from,
        to: recipient,
        replyTo: user.email,
        subject: email.subject,
        html: email.html,
        attachments,
      });
      logger.info(`Intervention request email sent to ${recipient} for site ${site.name}`);
    } else {
      logger.info(`[DEV] Intervention request (no SMTP configured):\n  To: ${recipient}\n  Subject: ${email.subject}\n  Files: ${files.length}`);
    }

    auditService.log({
      userId: req.user!.userId,
      action: 'intervention_requested',
      entityType: 'Site',
      entityId: siteId,
      details: { urgency, equipmentArea, siteName: site.name },
      ipAddress: req.ip,
    });

    res.json({ success: true });
  } catch (err) {
    next(err);
  } finally {
    for (const f of files) {
      fs.unlink(f.path, (e) => { if (e) logger.warn(`Failed to cleanup temp file ${f.path}: ${e.message}`); });
    }
  }
});
