import { Response, NextFunction } from 'express';
import { UserRole } from '@ppdk/database';
import { AuthenticatedRequest } from './requireAuth';

/**
 * Role-based access control guard.
 * Returns HTTP 403 when the authenticated user's role is not in `allowedRoles`.
 * Owner: Saw Cheng Rui (SCR)
 */
export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        error: 'Forbidden',
        message: `Role ${req.user.role} is not permitted to access this resource`,
      });
      return;
    }

    next();
  };
}
