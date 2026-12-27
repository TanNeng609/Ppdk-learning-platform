import { Router } from 'express';
import { asyncHandler } from '../shared/middleware/asyncHandler';
import { requireAuth } from '../shared/middleware/requireAuth';
import { requireRole } from '../shared/middleware/requireRole';
import { validateBody } from '../shared/utils/validator';
import { authController } from '../modules/auth/authController';
import { childLoginSchema, teacherLoginSchema } from '../modules/auth/authSchemas';
import { activityController } from '../modules/activity/activityController';
import { progressController } from '../modules/progress/progressController';
import { attemptSchema, syncSchema } from '../modules/progress/progressSchemas';
import { reportController } from '../modules/reporting/reportController';
import { planSchema } from '../modules/reporting/planSchema';

/**
 * Central API router with role guard per route.
 * Wrap every async controller in asyncHandler so a failed request cannot stop the API.
 * Owner: Saw Cheng Rui (SCR)
 */
export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'ppdk-backend-api' });
});

// UC1: Auth (public + authenticated /auth/me)
apiRouter.post('/auth/teacher/login', validateBody(teacherLoginSchema), asyncHandler(authController.teacherLogin));
apiRouter.get('/auth/avatars', asyncHandler(authController.listAvatars));
apiRouter.post('/auth/child/login', validateBody(childLoginSchema), asyncHandler(authController.childLogin));
apiRouter.get('/auth/me', requireAuth, asyncHandler(authController.me));

// UC2: Learning Activities
apiRouter.get('/children/me/activities', requireAuth, requireRole('CHILD'), asyncHandler(activityController.listMyActivities));
apiRouter.get('/activities/:id', requireAuth, requireRole('CHILD', 'TEACHER'), asyncHandler(activityController.getActivity));

// UC3 & UC4: Progress, Rewards & Offline Sync
apiRouter.post('/attempts', requireAuth, requireRole('CHILD'), validateBody(attemptSchema), asyncHandler(progressController.recordAttempt));
apiRouter.post('/attempts/sync', requireAuth, requireRole('CHILD'), validateBody(syncSchema), asyncHandler(progressController.syncOfflineAttempts));
apiRouter.get('/children/me/rewards', requireAuth, requireRole('CHILD'), asyncHandler(progressController.getMyRewards));

// UC5, UC6, UC7: Teacher Dashboard & Reporting (strictly TEACHER role)
apiRouter.get('/teacher/children', requireAuth, requireRole('TEACHER'), asyncHandler(reportController.listChildren));
apiRouter.get('/teacher/activities', requireAuth, requireRole('TEACHER'), asyncHandler(reportController.listActivities));
apiRouter.put('/teacher/children/:id/plan', requireAuth, requireRole('TEACHER'), validateBody(planSchema), asyncHandler(reportController.customizePlan));
apiRouter.get('/teacher/analytics/class', requireAuth, requireRole('TEACHER'), asyncHandler(reportController.getClassAnalytics));
apiRouter.get('/teacher/analytics/children/:id', requireAuth, requireRole('TEACHER'), asyncHandler(reportController.getChildAnalytics));
apiRouter.get('/teacher/reports/children/:id.pdf', requireAuth, requireRole('TEACHER'), asyncHandler(reportController.exportChildPdf));
