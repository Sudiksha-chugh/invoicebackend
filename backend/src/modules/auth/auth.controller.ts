import type { Request, Response } from 'express';
import * as authService from './auth.service.js';

export async function register(req: Request, res: Response) {
  const data = await authService.register(req.body, res);
  res.status(201).json({ success: true, data });
}

export async function login(req: Request, res: Response) {
  const data = await authService.login(req.body, res);
  res.json({ success: true, data });
}

export async function refresh(req: Request, res: Response) {
  const data = await authService.refresh(req.cookies?.refreshToken, res);
  res.json({ success: true, data });
}

export async function logout(req: Request, res: Response) {
  await authService.logout(req.user!._id.toString(), res);
  res.json({ success: true, data: { message: 'Logged out' } });
}
