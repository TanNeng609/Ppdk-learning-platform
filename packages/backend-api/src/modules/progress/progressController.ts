import { Request, Response } from 'express';

/**
 * Module 3: Progress & Rewards Controller (stub for LHB / TKJ).
 * Owner: Luqmaan Hyder Bhat (LHB)
 */
export const progressController = {
  async recordAttempt(_req: Request, res: Response): Promise<void> {
    res.status(501).json({ message: 'POST /api/attempts - to be implemented by LHB' });
  },
  async syncOfflineAttempts(_req: Request, res: Response): Promise<void> {
    res.status(501).json({ message: 'POST /api/attempts/sync - to be implemented by LHB & TKJ' });
  },
  async getMyRewards(_req: Request, res: Response): Promise<void> {
    res.status(501).json({ message: 'GET /api/children/me/rewards - to be implemented by LHB' });
  },
};
