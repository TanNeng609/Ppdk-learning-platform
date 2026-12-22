import { Response } from 'express';
import { AuthenticatedRequest } from '../../shared/middleware/requireAuth';
import { ActivityService } from './activityService';

const defaultService = new ActivityService();

/**
 * HTTP-only controller for Module 2: LearningActivity.
 * Owner: Tan Wei Neng (TWN)
 */
export function createActivityController(activityService: ActivityService = defaultService) {
  return {
    async listMyActivities(req: AuthenticatedRequest, res: Response): Promise<void> {
      const childId = req.user?.sub;
      if (!childId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const activities = await activityService.getAssignedActivities(childId);
      res.json({ activities });
    },

    async getActivity(req: AuthenticatedRequest, res: Response): Promise<void> {
      const activityId = String(req.params.id ?? '').trim();
      if (!activityId || activityId.length > 100) {
        res.status(400).json({ error: 'BadRequest', message: 'Invalid activity ID' });
        return;
      }

      const activity = await activityService.getActivityById(activityId);
      if (!activity) {
        res.status(404).json({ error: 'NotFound', message: 'Activity not found' });
        return;
      }

      res.json({ activity });
    },
  };
}

export const activityController = createActivityController();
