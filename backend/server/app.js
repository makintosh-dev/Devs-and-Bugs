import express from 'express';
import { AppError, BadRequestError, UnauthorizedError } from './domain/errors.js';
import { createSeededStore } from './domain/store.js';
import {
  InvalidWorkflowTransitionError,
  UnauthorizedWorkflowActionError,
} from './domain/workflowState.js';
import { AuthService } from './services/authService.js';
import { BugService } from './services/bugService.js';
import { CommentService } from './services/commentService.js';
import { DashboardService } from './services/dashboardService.js';
import { ProjectService } from './services/projectService.js';
import { UserService } from './services/userService.js';

// make sure route params like :id are positive integers before querying
function parseIdParam(raw, label) {
  const val = Array.isArray(raw) ? raw[0] : raw;
  const num = Number(val);
  if (!val || !Number.isInteger(num) || num <= 0) {
    throw new BadRequestError(`Invalid ${label} parameter.`);
  }
  return num;
}

export function createApiApp(customStore) {
  const store = customStore ?? createSeededStore();
  const authService = new AuthService(store);
  const userService = new UserService(store);
  const projectService = new ProjectService(store);
  const bugService = new BugService(store);
  const commentService = new CommentService(store);
  const dashboardService = new DashboardService(store);

  const app = express();
  app.use(express.json());

  // middleware to check Bearer JWT token and attach user object to req
  const requireAuth = (req, _res, next) => {
    try {
      const header = req.headers.authorization;
      if (!header || !header.startsWith('Bearer ')) {
        throw new UnauthorizedError('Missing or invalid Authorization header.');
      }
      const token = header.slice('Bearer '.length).trim();
      req.currentUser = authService.verifyToken(token);
      next();
    } catch (err) {
      next(err);
    }
  };

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'UP', service: 'devs-and-bugs-api' });
  });

  // Authentication
  app.post('/api/auth/login', (req, res, next) => {
    try {
      const { email, password } = req.body ?? {};
      res.status(200).json(authService.login(email, password));
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/auth/me', requireAuth, (req, res, next) => {
    try {
      res.json(authService.getProfile(req.currentUser.id));
    } catch (err) {
      next(err);
    }
  });

  app.put('/api/auth/me', requireAuth, (req, res, next) => {
    try {
      res.json(authService.updateOwnProfile(req.currentUser.id, req.body ?? {}));
    } catch (err) {
      next(err);
    }
  });

  // Users
  app.get('/api/users', requireAuth, (req, res, next) => {
    try {
      res.json(userService.listUsers(req.currentUser.role));
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/users/directory', requireAuth, (req, res, next) => {
    try {
      res.json(userService.listDirectory(req.currentUser.role));
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/users/:id', requireAuth, (req, res, next) => {
    try {
      const id = parseIdParam(req.params.id, 'user id');
      res.json(userService.getUserById(req.currentUser.id, req.currentUser.role, id));
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/users', requireAuth, (req, res, next) => {
    try {
      res.status(201).json(userService.createUser(req.currentUser.role, req.body ?? {}));
    } catch (err) {
      next(err);
    }
  });

  app.put('/api/users/:id', requireAuth, (req, res, next) => {
    try {
      const id = parseIdParam(req.params.id, 'user id');
      res.json(userService.updateUser(req.currentUser.role, id, req.body ?? {}));
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/users/:id/status', requireAuth, (req, res, next) => {
    try {
      const id = parseIdParam(req.params.id, 'user id');
      const { active } = req.body ?? {};
      if (typeof active !== 'boolean') {
        throw new BadRequestError('Boolean "active" field is required.');
      }
      res.json(
        userService.updateUserStatus(req.currentUser.id, req.currentUser.role, id, active)
      );
    } catch (err) {
      next(err);
    }
  });

  // Projects
  app.get('/api/projects', requireAuth, (req, res, next) => {
    try {
      res.json(projectService.listAccessibleProjects(req.currentUser.id, req.currentUser.role));
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/projects/:id', requireAuth, (req, res, next) => {
    try {
      const id = parseIdParam(req.params.id, 'project id');
      res.json(projectService.getProjectDetails(id, req.currentUser.id, req.currentUser.role));
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/projects', requireAuth, (req, res, next) => {
    try {
      res
        .status(201)
        .json(projectService.createProject(req.currentUser.id, req.currentUser.role, req.body ?? {}));
    } catch (err) {
      next(err);
    }
  });

  app.put('/api/projects/:id', requireAuth, (req, res, next) => {
    try {
      const id = parseIdParam(req.params.id, 'project id');
      res.json(projectService.updateProject(req.currentUser.role, id, req.body ?? {}));
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/projects/:id/members', requireAuth, (req, res, next) => {
    try {
      const projectId = parseIdParam(req.params.id, 'project id');
      const userId = parseIdParam(String(req.body?.userId ?? ''), 'userId');
      res
        .status(201)
        .json(projectService.addProjectMember(req.currentUser.id, req.currentUser.role, projectId, userId));
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/projects/:id/members/:userId', requireAuth, (req, res, next) => {
    try {
      const projectId = parseIdParam(req.params.id, 'project id');
      const userId = parseIdParam(req.params.userId, 'user id');
      projectService.removeProjectMember(req.currentUser.id, req.currentUser.role, projectId, userId);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  // Bugs
  app.post('/api/bugs/recommend-priority', requireAuth, (req, res, next) => {
    try {
      res.json(bugService.recommendPriority(req.body ?? {}));
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/bugs/my-assigned', requireAuth, (req, res, next) => {
    try {
      const status = req.query.status ? String(req.query.status) : undefined;
      res.json(bugService.listMyAssignedBugs(req.currentUser.id, req.currentUser.role, status));
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/projects/:id/bugs', requireAuth, (req, res, next) => {
    try {
      const projectId = parseIdParam(req.params.id, 'project id');
      res.json(
        bugService.listProjectBugs(req.currentUser.id, req.currentUser.role, projectId, {
          status: req.query.status ? String(req.query.status) : undefined,
          severity: req.query.severity ? String(req.query.severity) : undefined,
          priority: req.query.priority ? String(req.query.priority) : undefined,
          search: req.query.search ? String(req.query.search) : undefined,
          sortBy: req.query.sortBy,
          sortDir: req.query.sortDir,
          page: req.query.page !== undefined ? Number(req.query.page) : 0,
          size: req.query.size !== undefined ? Number(req.query.size) : 10,
        })
      );
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/bugs', requireAuth, (req, res, next) => {
    try {
      res.json(
        bugService.listBugs(req.currentUser.id, req.currentUser.role, {
          projectId: req.query.projectId ? Number(req.query.projectId) : undefined,
          status: req.query.status ? String(req.query.status) : undefined,
          severity: req.query.severity ? String(req.query.severity) : undefined,
          priority: req.query.priority ? String(req.query.priority) : undefined,
          assignedToId: req.query.assignedToId ? Number(req.query.assignedToId) : undefined,
          search: req.query.search ? String(req.query.search) : undefined,
          sortBy: req.query.sortBy,
          sortDir: req.query.sortDir,
          page: req.query.page !== undefined ? Number(req.query.page) : 0,
          size: req.query.size !== undefined ? Number(req.query.size) : 10,
        })
      );
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/bugs/:id', requireAuth, (req, res, next) => {
    try {
      const id = parseIdParam(req.params.id, 'bug id');
      res.json(bugService.getBugDetails(id, req.currentUser.id, req.currentUser.role));
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/bugs', requireAuth, (req, res, next) => {
    try {
      res
        .status(201)
        .json(bugService.createBug(req.currentUser.id, req.currentUser.role, req.body ?? {}));
    } catch (err) {
      next(err);
    }
  });

  app.put('/api/bugs/:id', requireAuth, (req, res, next) => {
    try {
      const id = parseIdParam(req.params.id, 'bug id');
      res.json(bugService.updateBug(req.currentUser.id, req.currentUser.role, id, req.body ?? {}));
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/bugs/:id/assign', requireAuth, (req, res, next) => {
    try {
      const id = parseIdParam(req.params.id, 'bug id');
      const assigneeId = parseIdParam(String(req.body?.assigneeId ?? ''), 'assigneeId');
      res.json(bugService.assignBug(req.currentUser.id, req.currentUser.role, id, assigneeId));
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/bugs/:id/status', requireAuth, (req, res, next) => {
    try {
      const id = parseIdParam(req.params.id, 'bug id');
      res.json(
        bugService.changeStatus(req.currentUser.id, req.currentUser.role, id, req.body?.status)
      );
    } catch (err) {
      next(err);
    }
  });

  // Comments & History
  app.get('/api/bugs/:id/comments', requireAuth, (req, res, next) => {
    try {
      const bugId = parseIdParam(req.params.id, 'bug id');
      res.json(commentService.listComments(req.currentUser.id, req.currentUser.role, bugId));
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/bugs/:id/comments', requireAuth, (req, res, next) => {
    try {
      const bugId = parseIdParam(req.params.id, 'bug id');
      res
        .status(201)
        .json(commentService.addComment(req.currentUser.id, req.currentUser.role, bugId, req.body?.content));
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/comments/:id', requireAuth, (req, res, next) => {
    try {
      const commentId = parseIdParam(req.params.id, 'comment id');
      commentService.deleteComment(req.currentUser.id, req.currentUser.role, commentId);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/bugs/:id/history', requireAuth, (req, res, next) => {
    try {
      const bugId = parseIdParam(req.params.id, 'bug id');
      res.json(bugService.getBugHistory(req.currentUser.id, req.currentUser.role, bugId));
    } catch (err) {
      next(err);
    }
  });

  // Dashboard
  app.get('/api/dashboard/summary', requireAuth, (req, res, next) => {
    try {
      res.json(dashboardService.getSummary(req.currentUser.id, req.currentUser.role));
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/dashboard/bug-status', requireAuth, (req, res, next) => {
    try {
      res.json(dashboardService.getBugStatusBreakdown(req.currentUser.id, req.currentUser.role));
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/dashboard/project-stats', requireAuth, (req, res, next) => {
    try {
      res.json(dashboardService.getProjectStats(req.currentUser.id, req.currentUser.role));
    } catch (err) {
      next(err);
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({
      status: 404,
      error: 'Not Found',
      message: 'API endpoint not found.',
      timestamp: new Date().toISOString(),
    });
  });

  app.use((err, _req, res, _next) => {
    if (
      err instanceof AppError ||
      err instanceof InvalidWorkflowTransitionError ||
      err instanceof UnauthorizedWorkflowActionError
    ) {
      res.status(err.statusCode).json({
        status: err.statusCode,
        error: err.name,
        message: err.message,
        timestamp: new Date().toISOString(),
      });
      return;
    }

    const message = err instanceof Error ? err.message : 'An unexpected internal error occurred.';
    res.status(500).json({
      status: 500,
      error: 'InternalServerError',
      message,
      timestamp: new Date().toISOString(),
    });
  });

  return { app, store };
}
