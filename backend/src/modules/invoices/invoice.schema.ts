import { z } from 'zod';

const lineItemSchema = z.object({
  description: z.string().min(1).max(500),
  quantity: z.number().positive(),
  unitPriceCents: z.number().int().min(0),
});

export const createInvoiceSchema = z
  .object({
    clientId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid client ID'),
    issueDate: z.coerce.date(),
    dueDate: z.coerce.date(),
    currency: z.string().length(3).toUpperCase().default('USD'),
    lineItems: z.array(lineItemSchema).min(1),
    taxRateBps: z.number().int().min(0).max(10000).default(0),
    notes: z.string().max(2000).optional(),
    terms: z.string().max(2000).optional(),
    status: z.enum(['draft', 'sent']).default('draft'),
  })
  .refine((data) => data.dueDate >= data.issueDate, {
    message: 'Due date must be on or after issue date',
    path: ['dueDate'],
  });

export const updateInvoiceSchema = z
  .object({
    clientId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
    issueDate: z.coerce.date().optional(),
    dueDate: z.coerce.date().optional(),
    currency: z.string().length(3).toUpperCase().optional(),
    lineItems: z.array(lineItemSchema).min(1).optional(),
    taxRateBps: z.number().int().min(0).max(10000).optional(),
    notes: z.string().max(2000).optional(),
    terms: z.string().max(2000).optional(),
  })
  .refine(
    (data) => {
      if (data.issueDate && data.dueDate) {
        return data.dueDate >= data.issueDate;
      }
      return true;
    },
    { message: 'Due date must be on or after issue date', path: ['dueDate'] },
  );

export const listInvoicesSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['draft', 'sent', 'paid', 'overdue', 'cancelled']).optional(),
  clientId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  search: z.string().max(200).optional(),
});

export const invoiceIdParamSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid invoice ID'),
});

export const updateStatusSchema = z.object({
  status: z.enum(['sent', 'paid', 'cancelled']),
});
