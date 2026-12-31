import { Request, Response } from 'express';
import { LearningPlanDTO } from '@ppdk/database';
import { AuthenticatedRequest } from '../../shared/middleware/requireAuth';
import { AnalyticsService } from './analyticsService';
import { createChildReportPdf } from './childReportPdf';
import { ReportService } from './reportService';

const defaultService = new ReportService();
const defaultAnalytics = new AnalyticsService();

/**
 * HTTP-only controller for Module 4: Teacher Dashboard & Reporting.
 * requireAuth and requireRole('TEACHER') run first, so req.user is always a teacher here.
 * Owner: Numaan Hussain Suhaff (NHS)
 */
export function createReportController(
  reportService: ReportService = defaultService,
  analyticsService: AnalyticsService = defaultAnalytics,
) {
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
    async getClassAnalytics(req: AuthenticatedRequest, res: Response): Promise<void> {
      res.json({ children: await analyticsService.getClass(req.user!.sub) });
    },
    async getChildAnalytics(req: AuthenticatedRequest, res: Response): Promise<void> {
      const child = await analyticsService.getChild(req.user!.sub, String(req.params.id));
      if (!child) {
        res.status(404).json({ error: 'NotFound', message: 'Child not found' });
        return;
      }
      res.json(child);
    },
    async exportChildPdf(req: AuthenticatedRequest, res: Response): Promise<void> {
      const teacher = req.user!;
      const child = await analyticsService.getChild(teacher.sub, String(req.params.id));
      if (!child) {
        res.status(404).json({ error: 'NotFound', message: 'Child not found' });
        return;
      }
      const pdf = await createChildReportPdf(child, teacher.fullName);
      res
        .set({
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'attachment; filename="progress-report.pdf"',
          'Cache-Control': 'no-store',
        })
        .send(pdf);
    },
  };
}

export const reportController = createReportController();
