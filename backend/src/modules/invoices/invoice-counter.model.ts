import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IInvoiceCounter extends Document {
  userId: Types.ObjectId;
  year: number;
  seq: number;
}

const invoiceCounterSchema = new Schema<IInvoiceCounter>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    year: { type: Number, required: true },
    seq: { type: Number, default: 0 },
  },
  { timestamps: false },
);

invoiceCounterSchema.index({ userId: 1, year: 1 }, { unique: true });

export const InvoiceCounter = mongoose.model<IInvoiceCounter>(
  'InvoiceCounter',
  invoiceCounterSchema,
);
