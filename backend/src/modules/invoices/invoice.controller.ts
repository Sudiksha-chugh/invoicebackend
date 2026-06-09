import type { Request, Response } from 'express';
import * as invoiceService from './invoice.service.js';

export async function create(req: Request, res: Response) {
  const data = await invoiceService.createInvoice(req.user!._id.toString(), req.body);
  res.status(201).json({ success: true, data });
}

export async function list(req: Request, res: Response) {
  const result = await invoiceService.listInvoices(req.user!._id.toString(), req.query as never);
  res.json({ success: true, ...result });
}

export async function stats(req: Request, res: Response) {
  const data = await invoiceService.getInvoiceStats(req.user!._id.toString());
  res.json({ success: true, data });
}

export async function getOne(req: Request, res: Response) {
  const data = await invoiceService.getInvoice(req.user!._id.toString(), req.params.id as string);
  res.json({ success: true, data });
}

export async function update(req: Request, res: Response) {
  const data = await invoiceService.updateInvoice(
    req.user!._id.toString(),
    req.params.id as string,
    req.body,
  );
  res.json({ success: true, data });
}

export async function updateStatus(req: Request, res: Response) {
  const data = await invoiceService.updateInvoiceStatus(
    req.user!._id.toString(),
    req.params.id as string,
    req.body.status,
  );
  res.json({ success: true, data });
}

export async function remove(req: Request, res: Response) {
  await invoiceService.deleteInvoice(req.user!._id.toString(), req.params.id as string);
  res.json({ success: true, data: { message: 'Invoice deleted' } });
}
