import { Types } from 'mongoose';
import { Invoice, type InvoiceStatus } from './invoice.model.js';
import { Client } from '../clients/client.model.js';
import { assertOwnership } from '../../utils/ownershipCheck.js';
import { AppError } from '../../utils/AppError.js';
import { computeLineItems, computeTotals, generateInvoiceNumber } from './invoice.utils.js';

async function assertClientBelongsToUser(userId: string, clientId: string) {
  await assertOwnership(Client, clientId, userId);
}

function assertEditable(status: InvoiceStatus) {
  if (status === 'paid' || status === 'cancelled') {
    throw new AppError('Invoice cannot be modified in its current status', 400, 'INVALID_REQUEST');
  }
}

export async function createInvoice(
  userId: string,
  data: {
    clientId: string;
    issueDate: Date;
    dueDate: Date;
    currency: string;
    lineItems: { description: string; quantity: number; unitPriceCents: number }[];
    taxRateBps: number;
    notes?: string;
    terms?: string;
    status: 'draft' | 'sent';
  },
) {
  await assertClientBelongsToUser(userId, data.clientId);

  const { lineItems, subtotalCents } = computeLineItems(data.lineItems);
  const { taxAmountCents, totalCents } = computeTotals(subtotalCents, data.taxRateBps);
  const invoiceNumber = await generateInvoiceNumber(userId);

  const invoice = await Invoice.create({
    userId,
    clientId: data.clientId,
    invoiceNumber,
    status: data.status,
    issueDate: data.issueDate,
    dueDate: data.dueDate,
    currency: data.currency,
    lineItems,
    subtotalCents,
    taxRateBps: data.taxRateBps,
    taxAmountCents,
    totalCents,
    notes: data.notes,
    terms: data.terms,
    sentAt: data.status === 'sent' ? new Date() : undefined,
  });

  return invoice.populate('clientId', 'name email company');
}

export async function listInvoices(
  userId: string,
  params: {
    page: number;
    limit: number;
    status?: InvoiceStatus;
    clientId?: string;
    search?: string;
  },
) {
  const filter: Record<string, unknown> = { userId, isDeleted: false };

  if (params.status) filter.status = params.status;
  if (params.clientId) filter.clientId = params.clientId;
  if (params.search) filter.$text = { $search: params.search };

  const skip = (params.page - 1) * params.limit;
  const [data, total] = await Promise.all([
    Invoice.find(filter)
      .populate('clientId', 'name email company')
      .sort(params.search ? { score: { $meta: 'textScore' } } : { createdAt: -1 })
      .skip(skip)
      .limit(params.limit)
      .lean(),
    Invoice.countDocuments(filter),
  ]);

  return {
    data,
    pagination: {
      total,
      page: params.page,
      limit: params.limit,
      totalPages: Math.ceil(total / params.limit) || 1,
    },
  };
}

export async function getInvoice(userId: string, invoiceId: string) {
  const invoice = await Invoice.findOne({
    _id: invoiceId,
    userId,
    isDeleted: false,
  }).populate('clientId', 'name email company phone address');

  if (!invoice) {
    throw new AppError('Resource not found', 404, 'NOT_FOUND');
  }

  return invoice;
}

export async function updateInvoice(
  userId: string,
  invoiceId: string,
  data: Partial<{
    clientId: string;
    issueDate: Date;
    dueDate: Date;
    currency: string;
    lineItems: { description: string; quantity: number; unitPriceCents: number }[];
    taxRateBps: number;
    notes: string;
    terms: string;
  }>,
) {
  const invoice = await assertOwnership(Invoice, invoiceId, userId);
  assertEditable(invoice.status);

  if (data.clientId) {
    await assertClientBelongsToUser(userId, data.clientId);
  }

  const updates: Record<string, unknown> = { ...data };

  if (data.lineItems || data.taxRateBps !== undefined) {
    const items = data.lineItems ?? invoice.lineItems.map((i) => ({
      description: i.description,
      quantity: i.quantity,
      unitPriceCents: i.unitPriceCents,
    }));
    const taxRateBps = data.taxRateBps ?? invoice.taxRateBps;
    const { lineItems, subtotalCents } = computeLineItems(items);
    const { taxAmountCents, totalCents } = computeTotals(subtotalCents, taxRateBps);
    updates.lineItems = lineItems;
    updates.subtotalCents = subtotalCents;
    updates.taxAmountCents = taxAmountCents;
    updates.totalCents = totalCents;
    updates.taxRateBps = taxRateBps;
  }

  const updated = await Invoice.findOneAndUpdate(
    { _id: invoiceId, userId, isDeleted: false },
    { $set: updates },
    { new: true },
  ).populate('clientId', 'name email company');

  if (!updated) throw new AppError('Resource not found', 404, 'NOT_FOUND');
  return updated;
}

export async function updateInvoiceStatus(
  userId: string,
  invoiceId: string,
  status: 'sent' | 'paid' | 'cancelled',
) {
  const invoice = await assertOwnership(Invoice, invoiceId, userId);

  if (status === 'sent' && !['draft'].includes(invoice.status)) {
    throw new AppError('Only draft invoices can be sent', 400, 'INVALID_REQUEST');
  }
  if (status === 'paid' && !['sent', 'overdue'].includes(invoice.status)) {
    throw new AppError('Only sent or overdue invoices can be marked paid', 400, 'INVALID_REQUEST');
  }
  if (status === 'cancelled' && invoice.status === 'paid') {
    throw new AppError('Paid invoices cannot be cancelled', 400, 'INVALID_REQUEST');
  }

  const updates: Record<string, unknown> = { status };
  if (status === 'sent') updates.sentAt = new Date();
  if (status === 'paid') updates.paidAt = new Date();

  const updated = await Invoice.findOneAndUpdate(
    { _id: invoiceId, userId, isDeleted: false },
    { $set: updates },
    { new: true },
  ).populate('clientId', 'name email company');

  if (!updated) throw new AppError('Resource not found', 404, 'NOT_FOUND');
  return updated;
}

export async function deleteInvoice(userId: string, invoiceId: string) {
  const invoice = await assertOwnership(Invoice, invoiceId, userId);
  if (invoice.status === 'paid') {
    throw new AppError('Paid invoices cannot be deleted', 400, 'INVALID_REQUEST');
  }

  await Invoice.updateOne(
    { _id: invoiceId, userId },
    { isDeleted: true, deletedAt: new Date() },
  );
}

export async function markOverdueInvoices(): Promise<number> {
  const now = new Date();
  const result = await Invoice.updateMany(
    {
      status: 'sent',
      dueDate: { $lt: now },
      isDeleted: false,
    },
    { $set: { status: 'overdue' } },
  );
  return result.modifiedCount;
}

export async function getInvoiceStats(userId: string) {
  const stats = await Invoice.aggregate([
    { $match: { userId: new Types.ObjectId(userId), isDeleted: false } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalCents: { $sum: '$totalCents' },
      },
    },
  ]);

  const summary = {
    draft: { count: 0, totalCents: 0 },
    sent: { count: 0, totalCents: 0 },
    paid: { count: 0, totalCents: 0 },
    overdue: { count: 0, totalCents: 0 },
    cancelled: { count: 0, totalCents: 0 },
  };

  for (const row of stats) {
    const key = row._id as InvoiceStatus;
    if (key in summary) {
      summary[key] = { count: row.count, totalCents: row.totalCents };
    }
  }

  return summary;
}
