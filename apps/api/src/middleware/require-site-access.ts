import type { Request, Response, NextFunction } from 'express';
import { UserSite } from '../db/models/index.js';
import { AppError } from './error-handler.js';

/**
 * Middleware that checks the authenticated user has access to the site
 * identified by `req.params[paramName]`.
 * Admins (icpe_admin, super_admin) pass through without check.
 */
export function requireSiteAccess(paramName = 'siteId') {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, 'Non authentifié');
      }

      // Admins can access all sites
      if (user.role === 'icpe_admin' || user.role === 'super_admin') {
        next();
        return;
      }

      const siteId = req.params[paramName];
      if (!siteId) {
        throw new AppError(400, 'Site ID manquant');
      }

      const userSite = await UserSite.findOne({
        where: { userId: user.userId, siteId },
      });

      if (!userSite) {
        throw new AppError(403, 'Accès refusé à ce site');
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}
