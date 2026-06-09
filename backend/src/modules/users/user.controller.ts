import type { Request, Response } from 'express';
import * as userService from './user.service.js';

export async function getMe(req: Request, res: Response) {
  const data = await userService.getMe(req.user!._id.toString());
  res.json({ success: true, data });
}

export async function updateMe(req: Request, res: Response) {
  const data = await userService.updateMe(req.user!._id.toString(), req.body);
  res.json({ success: true, data });
}

export async function exportData(req: Request, res: Response) {
  const data = await userService.exportUserData(req.user!._id.toString());
  res.json({ success: true, data });
}

export async function deleteAccount(req: Request, res: Response) {
  await userService.softDeleteAccount(req.user!._id.toString());
  res.json({ success: true, data: { message: 'Account scheduled for deletion' } });
}
