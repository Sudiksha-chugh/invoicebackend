import { Client } from './client.model.js';
import { assertOwnership } from '../../utils/ownershipCheck.js';
import { AppError } from '../../utils/AppError.js';

export async function createClient(
  userId: string,
  data: {
    name: string;
    email: string;
    company?: string;
    phone?: string;
    address?: string;
    notes?: string;
  },
) {
  try {
    const client = await Client.create({ ...data, userId, email: data.email.toLowerCase() });
    return client;
  } catch (err: unknown) {
    if (err && typeof err === 'object' && 'code' in err && err.code === 11000) {
      throw new AppError('A client with this email already exists', 409, 'CONFLICT');
    }
    throw err;
  }
}

export async function listClients(
  userId: string,
  params: { page: number; limit: number; search?: string },
) {
  const filter: Record<string, unknown> = { userId, isDeleted: false };

  if (params.search) {
    filter.$text = { $search: params.search };
  }

  const skip = (params.page - 1) * params.limit;
  const [data, total] = await Promise.all([
    Client.find(filter)
      .sort(params.search ? { score: { $meta: 'textScore' } } : { createdAt: -1 })
      .skip(skip)
      .limit(params.limit)
      .lean(),
    Client.countDocuments(filter),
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

export async function getClient(userId: string, clientId: string) {
  return assertOwnership(Client, clientId, userId);
}

export async function updateClient(
  userId: string,
  clientId: string,
  data: Partial<{
    name: string;
    email: string;
    company: string;
    phone: string;
    address: string;
    notes: string;
  }>,
) {
  await assertOwnership(Client, clientId, userId);

  if (data.email) {
    data.email = data.email.toLowerCase();
  }

  try {
    const client = await Client.findOneAndUpdate(
      { _id: clientId, userId, isDeleted: false },
      { $set: data },
      { new: true },
    );
    if (!client) throw new AppError('Resource not found', 404, 'NOT_FOUND');
    return client;
  } catch (err: unknown) {
    if (err && typeof err === 'object' && 'code' in err && err.code === 11000) {
      throw new AppError('A client with this email already exists', 409, 'CONFLICT');
    }
    throw err;
  }
}

export async function deleteClient(userId: string, clientId: string) {
  await assertOwnership(Client, clientId, userId);
  await Client.updateOne(
    { _id: clientId, userId },
    { isDeleted: true, deletedAt: new Date() },
  );
}
