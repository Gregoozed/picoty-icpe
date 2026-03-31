import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, Site, UserSite, Entity } from '../db/models/index.js';
import { config } from '../lib/config.js';
import { AppError } from '../middleware/error-handler.js';
import { authenticate } from '../middleware/auth.js';
import type { AuthPayload } from '../middleware/auth.js';
import { logger } from '../lib/logger.js';
import { auditService } from '../services/audit.js';

export const authRouter = Router();

const COOKIE_NAME = 'token';

function setTokenCookie(res: import('express').Response, token: string) {
  const isProduction = config.env === 'production';
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax',
    maxAge: 24 * 60 * 60 * 1000, // 24h
    path: '/',
  });
}

function clearTokenCookie(res: import('express').Response) {
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

const loginSchema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(1, 'Mot de passe requis'),
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const user = await User.findOne({ where: { email } });

    const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    const ua = req.headers['user-agent'] || 'unknown';

    if (!user || !user.isActive || !user.passwordHash) {
      logger.warn('Login failed: user not found or inactive', { email, ip, ua });
      auditService.log({ action: 'login_failed', entityType: 'User', details: { email, reason: 'not_found_or_inactive' }, ipAddress: String(ip) });
      throw new AppError(401, 'Email ou mot de passe incorrect');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      logger.warn('Login failed: invalid password', { email, userId: user.id, ip, ua });
      auditService.log({ userId: user.id, action: 'login_failed', entityType: 'User', entityId: user.id, details: { email, reason: 'invalid_password' }, ipAddress: String(ip) });
      throw new AppError(401, 'Email ou mot de passe incorrect');
    }

    const payload: AuthPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    const token = jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn as jwt.SignOptions['expiresIn'],
    });

    await user.update({ lastLogin: new Date() });

    logger.info('Login success', { userId: user.id, email: user.email, role: user.role, ip, ua });
    auditService.log({ userId: user.id, action: 'login_success', entityType: 'User', entityId: user.id, ipAddress: String(ip) });

    setTokenCookie(res, token);

    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/logout', authenticate, (req, res) => {
  auditService.log({ userId: req.user!.userId, action: 'logout', entityType: 'User', entityId: req.user!.userId, ipAddress: String(req.ip) });
  clearTokenCookie(res);
  res.json({ ok: true });
});

// ─── Demo endpoints (gated behind ENABLE_DEMO env var) ──────────────
if (config.enableDemo) {
  authRouter.post('/demo-login', async (req, res, next) => {
    try {
      const { email } = z.object({ email: z.string().email() }).parse(req.body);

      const user = await User.findOne({ where: { email } });
      if (!user || !user.isActive) {
        throw new AppError(401, 'Utilisateur non trouvé');
      }

      const payload: AuthPayload = {
        userId: user.id,
        email: user.email,
        role: user.role,
      };

      const token = jwt.sign(payload, config.jwt.secret, {
        expiresIn: config.jwt.expiresIn as jwt.SignOptions['expiresIn'],
      });

      await user.update({ lastLogin: new Date() });

      setTokenCookie(res, token);

      res.json({
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  authRouter.get('/demo-accounts', async (_req, res, next) => {
    try {
      const users = await User.findAll({
        where: { isActive: true },
        attributes: ['id', 'email', 'name', 'role'],
        order: [['role', 'ASC'], ['name', 'ASC']],
      });
      res.json({ accounts: users });
    } catch (error) {
      next(error);
    }
  });
}

// ─── Change password ─────────────────────────────────────────────────
const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Mot de passe actuel requis'),
  newPassword: z.string().min(8, 'Le nouveau mot de passe doit faire au moins 8 caractères'),
});

authRouter.post('/change-password', authenticate, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);

    const user = await User.findByPk(req.user!.userId);
    if (!user || !user.passwordHash) {
      throw new AppError(404, 'Utilisateur non trouvé');
    }

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      throw new AppError(401, 'Mot de passe actuel incorrect');
    }

    const hash = await bcrypt.hash(newPassword, 10);
    await user.update({ passwordHash: hash });

    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

authRouter.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user!.userId, {
      attributes: ['id', 'email', 'name', 'role', 'entityId'],
      include: [
        {
          model: Site,
          as: 'sites',
          attributes: ['id', 'name', 'region', 'dhycaId'],
          through: { attributes: [] },
        },
        {
          model: Entity,
          as: 'entity',
          attributes: ['id', 'name', 'slug'],
        },
      ],
    });

    if (!user) {
      throw new AppError(404, 'Utilisateur non trouvé');
    }

    res.json({ user });
  } catch (error) {
    next(error);
  }
});
