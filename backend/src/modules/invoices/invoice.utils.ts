import type { ILineItem } from './invoice.model.js';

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

export async function generateInvoiceNumber(userId: string): Promise<string> {
  const { Invoice } = await import('./invoice.model.js');
  const year = new Date().getFullYear();
  const prefix = `INV-${year}-`;

  const latest = await Invoice.findOne({
    userId,
    invoiceNumber: { $regex: `^${prefix}` },
  })
    .sort({ invoiceNumber: -1 })
    .select('invoiceNumber')
    .lean();

  const lastSeq = latest?.invoiceNumber
    ? parseInt(latest.invoiceNumber.replace(prefix, ''), 10)
    : 0;

  const nextSeq = (Number.isNaN(lastSeq) ? 0 : lastSeq) + 1;
  return `${prefix}${String(nextSeq).padStart(4, '0')}`;
}
