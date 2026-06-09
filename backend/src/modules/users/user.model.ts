import mongoose, { Schema, type Document, type Types } from 'mongoose';

export type UserRole = 'owner' | 'admin' | 'member';

export interface IUser extends Document {
  _id: Types.ObjectId;
  email: string;
  passwordHash?: string;
  name: string;
  companyName?: string;
  companyAddress?: string;
  role: UserRole;
  refreshTokenHash?: string;
  previousRefreshTokenHash?: string;
  failedLoginAttempts: number;
  lockedUntil?: Date;
  isDeleted: boolean;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    passwordHash: { type: String },
    name: { type: String, required: true, trim: true },
    companyName: { type: String, trim: true },
    companyAddress: { type: String, trim: true },
    role: { type: String, enum: ['owner', 'admin', 'member'], default: 'owner' },
    refreshTokenHash: { type: String },
    previousRefreshTokenHash: { type: String },
    failedLoginAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Date },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date },
  },
  { timestamps: true },
);

userSchema.index({ email: 1 }, { unique: true, partialFilterExpression: { isDeleted: false } });

export const User = mongoose.model<IUser>('User', userSchema);
