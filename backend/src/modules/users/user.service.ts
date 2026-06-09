import { User, type IUser } from './user.model.js';
import { Client } from '../clients/client.model.js';
import { Invoice } from '../invoices/invoice.model.js';
import { AppError } from '../../utils/AppError.js';

function toPublicUser(user: IUser) {
  return {
    _id: user._id,
    email: user.email,
    name: user.name,
    companyName: user.companyName,
    companyAddress: user.companyAddress,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function getMe(userId: string) {
  const user = await User.findOne({ _id: userId, isDeleted: false });
  if (!user) throw new AppError('User not found', 404, 'NOT_FOUND');
  return toPublicUser(user);
}

export async function updateMe(
  userId: string,
  data: { name?: string; companyName?: string; companyAddress?: string },
) {
  const user = await User.findOneAndUpdate(
    { _id: userId, isDeleted: false },
    { $set: data },
    { new: true },
  );
  if (!user) throw new AppError('User not found', 404, 'NOT_FOUND');
  return toPublicUser(user);
}

export async function exportUserData(userId: string) {
  const user = await User.findOne({ _id: userId, isDeleted: false }).lean();
  if (!user) throw new AppError('User not found', 404, 'NOT_FOUND');

  const [clients, invoices] = await Promise.all([
    Client.find({ userId, isDeleted: false }).lean(),
    Invoice.find({ userId, isDeleted: false }).lean(),
  ]);

  const { passwordHash, refreshTokenHash, previousRefreshTokenHash, ...safeUser } = user;
  return {
    user: safeUser,
    clients,
    invoices,
    exportedAt: new Date().toISOString(),
  };
}

export async function softDeleteAccount(userId: string) {
  const user = await User.findOne({ _id: userId, isDeleted: false });
  if (!user) throw new AppError('User not found', 404, 'NOT_FOUND');

  const now = new Date();
  await Promise.all([
    User.updateOne(
      { _id: userId },
      {
        $set: { isDeleted: true, deletedAt: now },
        $unset: { refreshTokenHash: '', previousRefreshTokenHash: '' },
      },
    ),
    Client.updateMany({ userId }, { isDeleted: true, deletedAt: now }),
    Invoice.updateMany({ userId }, { isDeleted: true, deletedAt: now }),
  ]);
}
