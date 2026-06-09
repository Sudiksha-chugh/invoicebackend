import mongoose, { Schema, type Document, type Types } from 'mongoose';

export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';

export interface ILineItem {
  description: string;
  quantity: number;
  unitPriceCents: number;
  amountCents: number;
}

export interface IInvoice extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  clientId: Types.ObjectId;
  invoiceNumber: string;
  status: InvoiceStatus;
  issueDate: Date;
  dueDate: Date;
  currency: string;
  lineItems: ILineItem[];
  subtotalCents: number;
  taxRateBps: number;
  taxAmountCents: number;
  totalCents: number;
  notes?: string;
  terms?: string;
  paidAt?: Date;
  sentAt?: Date;
  isDeleted: boolean;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const lineItemSchema = new Schema<ILineItem>(
  {
    description: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 0 },
    unitPriceCents: { type: Number, required: true, min: 0 },
    amountCents: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const invoiceSchema = new Schema<IInvoice>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    invoiceNumber: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['draft', 'sent', 'paid', 'overdue', 'cancelled'],
      default: 'draft',
    },
    issueDate: { type: Date, required: true },
    dueDate: { type: Date, required: true },
    currency: { type: String, default: 'USD', uppercase: true },
    lineItems: { type: [lineItemSchema], default: [] },
    subtotalCents: { type: Number, required: true, min: 0 },
    taxRateBps: { type: Number, default: 0, min: 0, max: 10000 },
    taxAmountCents: { type: Number, required: true, min: 0 },
    totalCents: { type: Number, required: true, min: 0 },
    notes: { type: String, trim: true },
    terms: { type: String, trim: true },
    paidAt: { type: Date },
    sentAt: { type: Date },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date },
  },
  { timestamps: true },
);

invoiceSchema.index(
  { userId: 1, invoiceNumber: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } },
);
invoiceSchema.index({ userId: 1, status: 1, dueDate: 1 });
invoiceSchema.index({ invoiceNumber: 'text', notes: 'text' });

export const Invoice = mongoose.model<IInvoice>('Invoice', invoiceSchema);
