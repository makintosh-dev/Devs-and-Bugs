import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { BadRequestError, ForbiddenError, UnauthorizedError } from '../domain/errors.js';

const DEFAULT_DEV_JWT_SECRET = 'devs-and-bugs-dev-only-jwt-secret-key-2026';

export function getJwtSecret() {
  return process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length > 0
    ? process.env.JWT_SECRET
    : DEFAULT_DEV_JWT_SECRET;
}

export function toUserSummaryDto(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    active: user.active,
    createdAt: user.createdAt,
  };
}

export class AuthService {
  constructor(store) {
    this.store = store;
  }

  login(emailInput, passwordInput) {
    const email = String(emailInput ?? '').trim().toLowerCase();
    const password = String(passwordInput ?? '');

    if (!email || !password) {
      throw new BadRequestError('Email and password are required.');
    }

    const user = this.store.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password.');
    }

    const passwordMatches = bcrypt.compareSync(password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedError('Invalid email or password.');
    }

    if (!user.active) {
      throw new ForbiddenError('Account is deactivated. Please contact an administrator.');
    }

    const token = jwt.sign(
      { sub: user.id, email: user.email, role: user.role },
      getJwtSecret(),
      { expiresIn: '12h' }
    );

    return {
      token,
      user: toUserSummaryDto(user),
    };
  }

  verifyToken(token) {
    try {
      const decoded = jwt.verify(token, getJwtSecret());
      const user = this.store.users.find((u) => u.id === Number(decoded.sub));
      if (!user || !user.active) {
        throw new UnauthorizedError('Session is invalid or user account is deactivated.');
      }
      return user;
    } catch {
      throw new UnauthorizedError('Invalid or expired authentication token.');
    }
  }

  getProfile(userId) {
    const user = this.store.users.find((u) => u.id === userId);
    if (!user) {
      throw new UnauthorizedError('Authenticated user not found.');
    }
    return toUserSummaryDto(user);
  }

  updateOwnProfile(userId, payload) {
    const user = this.store.users.find((u) => u.id === userId);
    if (!user) {
      throw new UnauthorizedError('Authenticated user not found.');
    }

    if (payload.name !== undefined) {
      const trimmed = String(payload.name).trim();
      if (trimmed.length < 2) {
        throw new BadRequestError('Name must be at least 2 characters.');
      }
      user.name = trimmed;
    }

    if (payload.newPassword !== undefined && payload.newPassword.length > 0) {
      if (
        !payload.currentPassword ||
        !bcrypt.compareSync(payload.currentPassword, user.passwordHash)
      ) {
        throw new BadRequestError('Current password is incorrect.');
      }
      if (payload.newPassword.length < 6) {
        throw new BadRequestError('New password must be at least 6 characters.');
      }
      user.passwordHash = bcrypt.hashSync(payload.newPassword, 8);
    }

    return toUserSummaryDto(user);
  }
}
