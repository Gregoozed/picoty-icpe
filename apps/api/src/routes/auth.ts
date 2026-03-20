import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, Site, UserSite } from '../db/models/index.js';
import { config } from '../lib/config.js';
import { AppError } from '../middleware/error-handler.js';
import { authenticate } from '../middleware/auth.js';
import type { AuthPayload } from '../middleware/auth.js';

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(1, 'Mot de passe requis'),
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const user = await User.findOne({ where: { email } });

    if (!user || !user.isActive || !user.passwordHash) {
      throw new AppError(401, 'Email ou mot de passe incorrect');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new AppError(401, 'Email ou mot de passe incorrect');
    }

    const payload: AuthPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    const token = jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn,
    });

    await user.update({ lastLogin: new Date() });

    res.json({
      token,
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

authRouter.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user!.userId, {
      attributes: ['id', 'email', 'name', 'role'],
      include: [
        {
          model: Site,
          as: 'sites',
          attributes: ['id', 'name', 'region'],
          through: { attributes: [] },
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
