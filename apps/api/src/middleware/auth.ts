import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../lib/config.js';
import { AppError } from './error-handler.js';

export interface AuthPayload {
  userId: string;
  email: string;
  role: 'station_manager' | 'icpe_admin' | 'super_admin';
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  // 1. Try httpOnly cookie first
  let token = req.cookies?.token;

  // 2. Fallback to Bearer header (backwards compat)
  if (!token) {
    const header = req.headers.authorization;
    if (header?.startsWith('Bearer ')) {
      token = header.slice(7);
    }
  }

  if (!token) {
    throw new AppError(401, 'Token manquant');
  }

  try {
    const payload = jwt.verify(token, config.jwt.secret) as AuthPayload;
    req.user = payload;
    next();
  } catch {
    throw new AppError(401, 'Token invalide ou expiré');
  }
}

export function authorize(...roles: AuthPayload['role'][]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new AppError(401, 'Non authentifié');
    }

    if (!roles.includes(req.user.role)) {
      throw new AppError(403, 'Accès refusé');
    }

    next();
  };
}
