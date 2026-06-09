import type { Request, Response } from 'express';
import * as clientService from './client.service.js';

export async function create(req: Request, res: Response) {
  const data = await clientService.createClient(req.user!._id.toString(), req.body);
  res.status(201).json({ success: true, data });
}

export async function list(req: Request, res: Response) {
  const result = await clientService.listClients(req.user!._id.toString(), req.query as never);
  res.json({ success: true, ...result });
}

export async function getOne(req: Request, res: Response) {
  const data = await clientService.getClient(req.user!._id.toString(), req.params.id as string);
  res.json({ success: true, data });
}

export async function update(req: Request, res: Response) {
  const data = await clientService.updateClient(
    req.user!._id.toString(),
    req.params.id as string,
    req.body,
  );
  res.json({ success: true, data });
}

export async function remove(req: Request, res: Response) {
  await clientService.deleteClient(req.user!._id.toString(), req.params.id as string);
  res.json({ success: true, data: { message: 'Client deleted' } });
}
