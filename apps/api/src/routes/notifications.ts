import { Router } from 'express';
import { Op } from 'sequelize';
import { Notification } from '../db/models/index.js';
import { authenticate } from '../middleware/auth.js';
import { AppError } from '../middleware/error-handler.js';

export const notificationsRouter = Router();

notificationsRouter.use(authenticate);

// Get notifications for current user (paginated)
notificationsRouter.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Number(req.query.limit) || 20);

    const { rows: notifications, count: total } = await Notification.findAndCountAll({
      where: { userId: req.user!.userId },
      order: [['createdAt', 'DESC']],
      offset: (page - 1) * limit,
      limit,
    });

    res.json({
      notifications,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
});

// Get unread count
notificationsRouter.get('/unread-count', async (req, res, next) => {
  try {
    const count = await Notification.count({
      where: { userId: req.user!.userId, isRead: false },
    });
    res.json({ count });
  } catch (error) {
    next(error);
  }
});

// Mark one as read
notificationsRouter.patch('/:id/read', async (req, res, next) => {
  try {
    const notif = await Notification.findOne({
      where: { id: req.params.id, userId: req.user!.userId },
    });
    if (!notif) throw new AppError(404, 'Notification non trouvee');

    await notif.update({ isRead: true, readAt: new Date() });
    res.json({ notification: notif });
  } catch (error) {
    next(error);
  }
});

// Mark all as read
notificationsRouter.patch('/read-all', async (req, res, next) => {
  try {
    await Notification.update(
      { isRead: true, readAt: new Date() },
      { where: { userId: req.user!.userId, isRead: false } },
    );
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});
