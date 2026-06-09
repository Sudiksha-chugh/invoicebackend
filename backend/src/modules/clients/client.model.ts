import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IClient extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  name: string;
  email: string;
  company?: string;
  phone?: string;
  address?: string;
  notes?: string;
  isDeleted: boolean;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const clientSchema = new Schema<IClient>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    company: { type: String, trim: true },
    phone: { type: String, trim: true },
    address: { type: String, trim: true },
    notes: { type: String, trim: true },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date },
  },
  { timestamps: true },
);

clientSchema.index(
  { userId: 1, email: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } },
);
clientSchema.index(
  { name: 'text', email: 'text', company: 'text' },
  { weights: { name: 3, email: 2, company: 1 } },
);

export const Client = mongoose.model<IClient>('Client', clientSchema);
