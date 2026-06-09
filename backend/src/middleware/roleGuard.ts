import type { Request, Response, NextFunction, RequestHandler } from 'express';
import type { UserRole } from '../modules/users/user.model.js';
import { AppError } from '../utils/AppError.js';

export function roleGuard(...allowedRoles: UserRole[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new AppError('Insufficient permissions', 403, 'FORBIDDEN'));
      return;
    }

    next();
  };
}
