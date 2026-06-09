import bcrypt from 'bcryptjs';
import type { Response } from 'express';
import { User } from '../users/user.model.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../../utils/jwt.js';
import { AppError } from '../../utils/AppError.js';
import { env } from '../../config/env.js';

const BCRYPT_ROUNDS = 12;
const LOCKOUT_THRESHOLD = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;
const REFRESH_COOKIE = 'refreshToken';

function setRefreshCookie(res: Response, token: string) {
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/api/v1/auth',
  });
}

function clearRefreshCookie(res: Response) {
  res.clearCookie(REFRESH_COOKIE, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api/v1/auth',
  });
}

function toAuthResponse(user: InstanceType<typeof User>) {
  const accessToken = signAccessToken({
    sub: user._id.toString(),
    email: user.email,
  });

  return {
    accessToken,
    user: {
      _id: user._id,
      email: user.email,
      name: user.name,
      companyName: user.companyName,
      role: user.role,
    },
  };
}

async function clearRefreshTokenHashes(userId: string) {
  await User.updateOne(
    { _id: userId },
    { $unset: { refreshTokenHash: '', previousRefreshTokenHash: '' } },
  );
}

async function storeRefreshToken(userId: string, refreshToken: string) {
  const refreshTokenHash = await bcrypt.hash(refreshToken, BCRYPT_ROUNDS);
  await User.updateOne(
    { _id: userId },
    {
      $set: { refreshTokenHash },
      $unset: { previousRefreshTokenHash: '' },
    },
  );
}

function assertNotLocked(user: InstanceType<typeof User>) {
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    throw new AppError('Account temporarily locked. Try again later.', 401, 'UNAUTHORIZED');
  }
}

async function recordFailedLogin(user: InstanceType<typeof User>) {
  const attempts = user.failedLoginAttempts + 1;
  const update: Record<string, unknown> = { failedLoginAttempts: attempts };

  if (attempts >= LOCKOUT_THRESHOLD) {
    update.lockedUntil = new Date(Date.now() + LOCKOUT_DURATION_MS);
    update.failedLoginAttempts = 0;
  }

  await User.updateOne({ _id: user._id }, update);
}

export async function register(
  data: { email: string; password: string; name: string; companyName?: string },
  res: Response,
) {
  const existing = await User.findOne({ email: data.email.toLowerCase(), isDeleted: false });
  if (existing) {
    throw new AppError('Unable to create account', 409, 'CONFLICT');
  }

  const passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS);
  const user = await User.create({
    email: data.email.toLowerCase(),
    passwordHash,
    name: data.name,
    companyName: data.companyName,
    role: 'owner',
  });

  const refreshToken = signRefreshToken(user._id.toString());
  await storeRefreshToken(user._id.toString(), refreshToken);
  setRefreshCookie(res, refreshToken);

  return toAuthResponse(user);
}

export async function login(
  data: { email: string; password: string },
  res: Response,
) {
  const user = await User.findOne({ email: data.email.toLowerCase(), isDeleted: false });
  if (!user || !user.passwordHash) {
    throw new AppError('Invalid email or password', 401, 'UNAUTHORIZED');
  }

  assertNotLocked(user);

  const valid = await bcrypt.compare(data.password, user.passwordHash);
  if (!valid) {
    await recordFailedLogin(user);
    throw new AppError('Invalid email or password', 401, 'UNAUTHORIZED');
  }

  await User.updateOne(
    { _id: user._id },
    { $set: { failedLoginAttempts: 0 }, $unset: { lockedUntil: '' } },
  );

  const refreshToken = signRefreshToken(user._id.toString());
  await storeRefreshToken(user._id.toString(), refreshToken);
  setRefreshCookie(res, refreshToken);

  return toAuthResponse(user);
}

export async function refresh(refreshToken: string | undefined, res: Response) {
  if (!refreshToken) {
    throw new AppError('Refresh token required', 401, 'REFRESH_TOKEN_INVALID');
  }

  let payload: { sub: string };
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new AppError('Invalid refresh token', 401, 'REFRESH_TOKEN_INVALID');
  }

  const user = await User.findOne({ _id: payload.sub, isDeleted: false });
  if (!user?.refreshTokenHash) {
    throw new AppError('Invalid refresh token', 401, 'REFRESH_TOKEN_INVALID');
  }

  const matchesCurrent = await bcrypt.compare(refreshToken, user.refreshTokenHash);

  if (!matchesCurrent) {
    if (user.previousRefreshTokenHash) {
      const matchesPrevious = await bcrypt.compare(refreshToken, user.previousRefreshTokenHash);
      if (matchesPrevious) {
        await clearRefreshTokenHashes(user._id.toString());
        clearRefreshCookie(res);
        throw new AppError('Refresh token reuse detected', 401, 'REFRESH_TOKEN_INVALID');
      }
    }
    throw new AppError('Invalid refresh token', 401, 'REFRESH_TOKEN_INVALID');
  }

  const newRefreshToken = signRefreshToken(user._id.toString());
  const newHash = await bcrypt.hash(newRefreshToken, BCRYPT_ROUNDS);

  await User.updateOne(
    { _id: user._id },
    { refreshTokenHash: newHash, previousRefreshTokenHash: user.refreshTokenHash },
  );

  setRefreshCookie(res, newRefreshToken);

  return {
    accessToken: signAccessToken({ sub: user._id.toString(), email: user.email }),
  };
}

export async function logout(userId: string, res: Response) {
  await clearRefreshTokenHashes(userId);
  clearRefreshCookie(res);
}
