import type { Request, Response, NextFunction, RequestHandler } from 'express';
import { User } from '../modules/users/user.model.js';
import { verifyAccessToken } from '../utils/jwt.js';
import { AppError } from '../utils/AppError.js';

export const requireAuth: RequestHandler = async (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const token = header.slice(7);
    const payload = verifyAccessToken(token);

    const user = await User.findOne({
      _id: payload.sub,
      isDeleted: false,
    }).select('-passwordHash -refreshTokenHash');

    if (!user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};
