import { Model, Types } from 'mongoose';
import { AppError } from './AppError.js';

export async function assertOwnership<T extends { userId: Types.ObjectId }>(
  ModelClass: Model<T>,
  resourceId: string,
  userId: string,
): Promise<T> {
  if (!Types.ObjectId.isValid(resourceId)) {
    throw new AppError('Resource not found', 404, 'NOT_FOUND');
  }

  const doc = await ModelClass.findOne({
    _id: new Types.ObjectId(resourceId),
    userId: new Types.ObjectId(userId),
    isDeleted: false,
  });

  if (!doc) {
    throw new AppError('Resource not found', 404, 'NOT_FOUND');
  }

  return doc;
}
