import { Request, Response } from 'express';
import { LearningPlanDTO } from '@ppdk/database';
import { AuthenticatedRequest } from '../../shared/middleware/requireAuth';
import { ReportService } from './reportService';

const defaultService = new ReportService();

/**
 * HTTP-only controller for Module 4: Teacher Dashboard & Reporting.
 * requireAuth and requireRole('TEACHER') run first, so req.user is always a teacher here.
 * Owner: Numaan Hussain Suhaff (NHS), covered by Luqmaan Hyder Bhat (LHB)
 */
export function createReportController(reportService: ReportService = defaultService) {
  return {
    async listChildren(req: AuthenticatedRequest, res: Response): Promise<void> {
      res.json({ children: await reportService.listChildren(req.user!.sub) });
    },
    async listActivities(_req: Request, res: Response): Promise<void> {
      res.json({ activities: await reportService.listActivities() });
    },
    async customizePlan(req: AuthenticatedRequest, res: Response): Promise<void> {
      const plan = req.body as LearningPlanDTO;
      const result = await reportService.savePlan(req.user!.sub, String(req.params.id), plan);
      if (result.ok) {
        res.json(result.plan);
      } else if (result.reason === 'CHILD_NOT_FOUND') {
        res.status(404).json({ error: 'NotFound', message: 'Child not found' });
      } else {
        res.status(400).json({ error: 'BadRequest', message: 'Unknown activity in plan' });
      }
    },
    async getClassAnalytics(_req: Request, res: Response): Promise<void> {
      res.status(501).json({ message: 'GET /api/teacher/analytics/class - to be implemented by NHS' });
    },
    async getChildAnalytics(_req: Request, res: Response): Promise<void> {
      res.status(501).json({ message: 'GET /api/teacher/analytics/children/:id - to be implemented by NHS' });
    },
    async exportChildPdf(_req: Request, res: Response): Promise<void> {
      res.status(501).json({ message: 'GET /api/teacher/reports/children/:id.pdf - to be implemented by NHS' });
    },
  };
}

export const reportController = createReportController();
