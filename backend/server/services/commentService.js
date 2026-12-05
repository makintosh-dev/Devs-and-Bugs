import { Role } from '../domain/types.js';
import { BadRequestError, ForbiddenError, NotFoundError } from '../domain/errors.js';
import { ProjectService } from './projectService.js';

export class CommentService {
  constructor(store) {
    this.store = store;
    this.projectService = new ProjectService(store);
  }

  listComments(actorId, actorRole, bugId) {
    const bug = this.store.bugs.find((b) => b.id === bugId);
    if (!bug) {
      throw new NotFoundError(`Bug #${bugId} not found.`);
    }
    if (!this.projectService.canAccessProject(bug.projectId, actorId, actorRole)) {
      throw new ForbiddenError('You cannot view comments on a bug outside your projects.');
    }

    return this.store.comments
      .filter((c) => c.bugId === bugId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((c) => {
        const author = this.store.users.find((u) => u.id === c.userId);
        return {
          id: c.id,
          bugId: c.bugId,
          userId: c.userId,
          userName: author ? author.name : 'Unknown',
          userRole: author ? author.role : Role.MEMBER,
          content: c.content,
          createdAt: c.createdAt,
        };
      });
  }

  addComment(actorId, actorRole, bugId, contentInput) {
    const bug = this.store.bugs.find((b) => b.id === bugId);
    if (!bug) {
      throw new NotFoundError(`Bug #${bugId} not found.`);
    }
    if (!this.projectService.canAccessProject(bug.projectId, actorId, actorRole)) {
      throw new ForbiddenError('You cannot comment on a bug you do not have access to.');
    }

    const content = String(contentInput ?? '').trim();
    if (!content) {
      throw new BadRequestError('Comment content cannot be empty.');
    }

    const author = this.store.users.find((u) => u.id === actorId);
    const comment = {
      id: this.store.sequences.comment++,
      bugId,
      userId: actorId,
      content,
      createdAt: new Date().toISOString(),
    };

    this.store.comments.push(comment);
    return {
      id: comment.id,
      bugId: comment.bugId,
      userId: comment.userId,
      userName: author ? author.name : 'Unknown',
      userRole: author ? author.role : actorRole,
      content: comment.content,
      createdAt: comment.createdAt,
    };
  }

  deleteComment(actorId, actorRole, commentId) {
    const index = this.store.comments.findIndex((c) => c.id === commentId);
    if (index === -1) {
      throw new NotFoundError(`Comment #${commentId} not found.`);
    }

    const comment = this.store.comments[index];
    if (comment.userId !== actorId && actorRole !== Role.ADMIN) {
      throw new ForbiddenError('You can only delete your own comments.');
    }

    this.store.comments.splice(index, 1);
  }
}
