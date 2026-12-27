import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../../shared/middleware/requireAuth';
import { ChildLoginInput, TeacherLoginInput } from './authSchemas';
import { AuthService } from './authService';

const defaultService = new AuthService();

/**
 * HTTP-only controller for Module 1: User Login & Authentication.
 * Request bodies are validated by validateBody in api.route.ts.
 * Owner: Saw Cheng Rui (SCR)
 */
export function createAuthController(authService: AuthService = defaultService) {
  return {
    async teacherLogin(req: Request, res: Response): Promise<void> {
      const { email, password } = req.body as TeacherLoginInput;
      const result = await authService.loginTeacher(email, password);
      if (!result.ok) {
        res.status(result.status).json({ error: result.error, message: result.message });
        return;
      }

      res.json({ token: result.token, user: result.user });
    },

    async listAvatars(req: Request, res: Response): Promise<void> {
      const classroom = typeof req.query.classroom === 'string' ? req.query.classroom : undefined;
      const children = await authService.listAvatars(classroom);
      res.json({ children });
    },

    async childLogin(req: Request, res: Response): Promise<void> {
      const { avatarId, pin } = req.body as ChildLoginInput;
      const result = await authService.loginChild(avatarId, pin);
      if (!result.ok) {
        if (result.status === 423) {
          res.status(423).json({
            error: result.error,
            message: result.message,
            lockedUntil: result.lockedUntil,
          });
          return;
        }
        res.status(result.status).json({ error: result.error, message: result.message });
        return;
      }

      res.json({
        token: result.token,
        user: result.user,
        sensoryPref: result.sensoryPref,
      });
    },

    async me(req: AuthenticatedRequest, res: Response): Promise<void> {
      const userId = req.user?.sub;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized', message: 'Missing user session' });
        return;
      }

      const current = await authService.getCurrentUser(userId);
      if (!current) {
        res.status(401).json({ error: 'Unauthorized', message: 'User not found' });
        return;
      }

      res.json(current);
    },
  };
}

export const authController = createAuthController();
