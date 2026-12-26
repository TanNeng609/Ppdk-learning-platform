import { Response } from 'express';
import { AttemptSubmissionDTO } from '@ppdk/database';
import { AuthenticatedRequest } from '../../shared/middleware/requireAuth';
import { ProgressService } from './progressService';

const defaultService = new ProgressService();

/**
 * HTTP-only controller for Module 3: Progress & Rewards.
 * Bodies are checked by validateBody in api.route.ts. The child always comes from the token.
 * Owner: Luqmaan Hyder Bhat (LHB)
 */
export function createProgressController(progressService: ProgressService = defaultService) {
  return {
    async recordAttempt(req: AuthenticatedRequest, res: Response): Promise<void> {
      const result = await progressService.recordAttempt(
        req.user!.sub,
        req.body as AttemptSubmissionDTO,
      );
      if (result.ok) {
        res.json(result.reward);
      } else if (result.reason === 'NOT_ASSIGNED') {
        res.status(403).json({
          error: 'Forbidden',
          message: 'Activity is not assigned to this child',
        });
      } else {
        res.status(409).json({ error: 'Conflict', message: 'Attempt ID is already in use' });
      }
    },

    async syncOfflineAttempts(req: AuthenticatedRequest, res: Response): Promise<void> {
      const { attempts } = req.body as { attempts: AttemptSubmissionDTO[] };
      res.json(await progressService.syncOfflineAttempts(req.user!.sub, attempts));
    },

    async getMyRewards(req: AuthenticatedRequest, res: Response): Promise<void> {
      res.json(await progressService.getRewards(req.user!.sub));
    },
  };
}

export const progressController = createProgressController();
