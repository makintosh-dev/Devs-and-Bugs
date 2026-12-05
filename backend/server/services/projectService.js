import { BugStatus, Role } from '../domain/types.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../domain/errors.js';

export class ProjectService {
  constructor(store) {
    this.store = store;
  }

  isMember(projectId, userId) {
    return this.store.projectMembers.some(
      (pm) => pm.projectId === projectId && pm.userId === userId
    );
  }

  canAccessProject(projectId, userId, role) {
    if (role === Role.ADMIN) {
      return true;
    }
    return this.isMember(projectId, userId);
  }

  toProjectDto(project, includeMembers = false) {
    const creator = this.store.users.find((u) => u.id === project.createdById);
    const members = this.store.projectMembers.filter((pm) => pm.projectId === project.id);
    const projectBugs = this.store.bugs.filter((b) => b.projectId === project.id);
    const openBugs = projectBugs.filter((b) => b.status !== BugStatus.CLOSED).length;

    const dto = {
      id: project.id,
      name: project.name,
      description: project.description,
      createdById: project.createdById,
      createdByName: creator ? creator.name : 'Unknown',
      active: project.active,
      createdAt: project.createdAt,
      memberCount: members.length,
      openBugCount: openBugs,
      totalBugCount: projectBugs.length,
    };

    if (includeMembers) {
      dto.members = members.map((pm) => {
        const user = this.store.users.find((u) => u.id === pm.userId);
        return {
          id: pm.id,
          projectId: pm.projectId,
          userId: pm.userId,
          userName: user ? user.name : 'Unknown',
          userEmail: user ? user.email : '',
          userRole: user ? user.role : Role.MEMBER,
          userActive: user ? user.active : false,
          joinedAt: pm.joinedAt,
        };
      });
    }

    return dto;
  }

  listAccessibleProjects(userId, role) {
    const accessible =
      role === Role.ADMIN
        ? this.store.projects
        : this.store.projects.filter((p) => this.isMember(p.id, userId));

    return accessible.map((p) => this.toProjectDto(p, true));
  }

  getProjectDetails(projectId, userId, role) {
    const project = this.store.projects.find((p) => p.id === projectId);
    if (!project) {
      throw new NotFoundError(`Project #${projectId} not found.`);
    }

    if (!this.canAccessProject(projectId, userId, role)) {
      throw new ForbiddenError('You do not have access to this project.');
    }

    return this.toProjectDto(project, true);
  }

  createProject(actorId, actorRole, input) {
    if (actorRole !== Role.ADMIN) {
      throw new ForbiddenError('Only administrators can create projects.');
    }

    const name = String(input.name ?? '').trim();
    const description = String(input.description ?? '').trim();

    if (name.length < 2) {
      throw new BadRequestError('Project name must be at least 2 characters.');
    }
    if (!description) {
      throw new BadRequestError('Project description is required.');
    }

    const duplicate = this.store.projects.find(
      (p) => p.name.toLowerCase() === name.toLowerCase()
    );
    if (duplicate) {
      throw new ConflictError(`A project named "${name}" already exists.`);
    }

    const project = {
      id: this.store.sequences.project++,
      name,
      description,
      createdById: actorId,
      active: true,
      createdAt: new Date().toISOString(),
    };

    this.store.projects.push(project);
    return this.toProjectDto(project, true);
  }

  updateProject(actorRole, projectId, input) {
    if (actorRole !== Role.ADMIN) {
      throw new ForbiddenError('Only administrators can update or deactivate projects.');
    }

    const project = this.store.projects.find((p) => p.id === projectId);
    if (!project) {
      throw new NotFoundError(`Project #${projectId} not found.`);
    }

    if (input.name !== undefined) {
      const name = String(input.name).trim();
      if (name.length < 2) {
        throw new BadRequestError('Project name must be at least 2 characters.');
      }
      const duplicate = this.store.projects.find(
        (p) => p.id !== projectId && p.name.toLowerCase() === name.toLowerCase()
      );
      if (duplicate) {
        throw new ConflictError(`A project named "${name}" already exists.`);
      }
      project.name = name;
    }

    if (input.description !== undefined) {
      const description = String(input.description).trim();
      if (!description) {
        throw new BadRequestError('Project description cannot be empty.');
      }
      project.description = description;
    }

    if (input.active !== undefined) {
      project.active = Boolean(input.active);
    }

    return this.toProjectDto(project, true);
  }

  addProjectMember(actorId, actorRole, projectId, targetUserId) {
    const project = this.store.projects.find((p) => p.id === projectId);
    if (!project) {
      throw new NotFoundError(`Project #${projectId} not found.`);
    }

    const canManage =
      actorRole === Role.ADMIN ||
      (actorRole === Role.MANAGER && this.isMember(projectId, actorId));

    if (!canManage) {
      throw new ForbiddenError(
        'Only administrators or assigned project managers can manage membership.'
      );
    }

    const user = this.store.users.find((u) => u.id === targetUserId);
    if (!user) {
      throw new NotFoundError(`User #${targetUserId} not found.`);
    }
    if (!user.active) {
      throw new BadRequestError('Cannot add a deactivated user to a project.');
    }

    if (this.isMember(projectId, targetUserId)) {
      throw new ConflictError(`${user.name} is already a member of this project.`);
    }

    this.store.projectMembers.push({
      id: this.store.sequences.projectMember++,
      projectId,
      userId: targetUserId,
      joinedAt: new Date().toISOString(),
    });

    return this.toProjectDto(project, true);
  }

  removeProjectMember(actorId, actorRole, projectId, targetUserId) {
    const project = this.store.projects.find((p) => p.id === projectId);
    if (!project) {
      throw new NotFoundError(`Project #${projectId} not found.`);
    }

    const canManage =
      actorRole === Role.ADMIN ||
      (actorRole === Role.MANAGER && this.isMember(projectId, actorId));

    if (!canManage) {
      throw new ForbiddenError(
        'Only administrators or assigned project managers can manage membership.'
      );
    }

    const index = this.store.projectMembers.findIndex(
      (pm) => pm.projectId === projectId && pm.userId === targetUserId
    );
    if (index === -1) {
      throw new NotFoundError('User is not a member of this project.');
    }

    this.store.projectMembers.splice(index, 1);
    return this.toProjectDto(project, true);
  }
}
