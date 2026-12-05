import bcrypt from 'bcryptjs';
import { Role } from '../domain/types.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../domain/errors.js';
import { toUserSummaryDto } from './authService.js';

export class UserService {
  constructor(store) {
    this.store = store;
  }

  listUsers(actorRole) {
    if (actorRole !== Role.ADMIN) {
      throw new ForbiddenError('Only administrators can view the full user management list.');
    }
    return this.store.users.map(toUserSummaryDto);
  }

  listDirectory(actorRole) {
    if (actorRole !== Role.ADMIN && actorRole !== Role.MANAGER) {
      throw new ForbiddenError('Only administrators and managers can view the member directory.');
    }
    return this.store.users.filter((u) => u.active).map(toUserSummaryDto);
  }

  getUserById(actorId, actorRole, targetId) {
    if (actorRole !== Role.ADMIN && actorId !== targetId) {
      throw new ForbiddenError('You do not have permission to view this user profile.');
    }
    const user = this.store.users.find((u) => u.id === targetId);
    if (!user) {
      throw new NotFoundError(`User #${targetId} not found.`);
    }
    return toUserSummaryDto(user);
  }

  createUser(actorRole, input) {
    if (actorRole !== Role.ADMIN) {
      throw new ForbiddenError('Only administrators can create user accounts.');
    }

    const name = String(input.name ?? '').trim();
    const email = String(input.email ?? '').trim().toLowerCase();
    const password = String(input.password ?? '');
    const role = input.role;

    if (name.length < 2) {
      throw new BadRequestError('Name must be at least 2 characters.');
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestError('A valid email address is required.');
    }
    if (password.length < 6) {
      throw new BadRequestError('Password must be at least 6 characters.');
    }
    if (!role || !Object.values(Role).includes(role)) {
      throw new BadRequestError('A valid role (ADMIN, MANAGER, or MEMBER) is required.');
    }

    const existing = this.store.users.find((u) => u.email.toLowerCase() === email);
    if (existing) {
      throw new ConflictError(`An account with email "${email}" already exists.`);
    }

    const newUser = {
      id: this.store.sequences.user++,
      name,
      email,
      passwordHash: bcrypt.hashSync(password, 8),
      role,
      active: input.active !== undefined ? Boolean(input.active) : true,
      createdAt: new Date().toISOString(),
    };

    this.store.users.push(newUser);
    return toUserSummaryDto(newUser);
  }

  updateUser(actorRole, targetId, input) {
    if (actorRole !== Role.ADMIN) {
      throw new ForbiddenError('Only administrators can update user accounts.');
    }

    const user = this.store.users.find((u) => u.id === targetId);
    if (!user) {
      throw new NotFoundError(`User #${targetId} not found.`);
    }

    if (input.name !== undefined) {
      const name = String(input.name).trim();
      if (name.length < 2) {
        throw new BadRequestError('Name must be at least 2 characters.');
      }
      user.name = name;
    }

    if (input.email !== undefined) {
      const email = String(input.email).trim().toLowerCase();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new BadRequestError('A valid email address is required.');
      }
      const duplicate = this.store.users.find(
        (u) => u.id !== targetId && u.email.toLowerCase() === email
      );
      if (duplicate) {
        throw new ConflictError(`Email "${email}" is already in use.`);
      }
      user.email = email;
    }

    if (input.role !== undefined) {
      if (!Object.values(Role).includes(input.role)) {
        throw new BadRequestError('Invalid role.');
      }
      user.role = input.role;
    }

    if (input.password !== undefined && input.password.length > 0) {
      if (input.password.length < 6) {
        throw new BadRequestError('Password must be at least 6 characters.');
      }
      user.passwordHash = bcrypt.hashSync(input.password, 8);
    }

    return toUserSummaryDto(user);
  }

  updateUserStatus(actorId, actorRole, targetId, active) {
    if (actorRole !== Role.ADMIN) {
      throw new ForbiddenError('Only administrators can activate or deactivate user accounts.');
    }
    if (actorId === targetId && !active) {
      throw new BadRequestError('Administrators cannot deactivate their own active session.');
    }

    const user = this.store.users.find((u) => u.id === targetId);
    if (!user) {
      throw new NotFoundError(`User #${targetId} not found.`);
    }

    user.active = Boolean(active);
    return toUserSummaryDto(user);
  }
}
