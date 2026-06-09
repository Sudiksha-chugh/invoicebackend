import { Types } from 'mongoose';
import type { ILineItem } from './invoice.model.js';
import { InvoiceCounter } from './invoice-counter.model.js';

export interface LineItemInput {
  description: string;
  quantity: number;
  unitPriceCents: number;
}

export function computeLineItems(items: LineItemInput[]): {
  lineItems: ILineItem[];
  subtotalCents: number;
} {
  const lineItems = items.map((item) => {
    const amountCents = Math.round(item.quantity * item.unitPriceCents);
    return {
      description: item.description,
      quantity: item.quantity,
      unitPriceCents: item.unitPriceCents,
      amountCents,
    };
  });

  const subtotalCents = lineItems.reduce((sum, item) => sum + item.amountCents, 0);
  return { lineItems, subtotalCents };
}

export function computeTotals(subtotalCents: number, taxRateBps: number) {
  const taxAmountCents = Math.round((subtotalCents * taxRateBps) / 10000);
  const totalCents = subtotalCents + taxAmountCents;
  return { taxAmountCents, totalCents };
}

/** Atomically allocates the next invoice number for a user/year pair. */
export async function generateInvoiceNumber(userId: string): Promise<string> {
  const year = new Date().getFullYear();

  const counter = await InvoiceCounter.findOneAndUpdate(
    { userId: new Types.ObjectId(userId), year },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
  );

  if (!counter) {
    throw new Error('Failed to allocate invoice number');
  }

  return `INV-${year}-${String(counter.seq).padStart(4, '0')}`;
}
