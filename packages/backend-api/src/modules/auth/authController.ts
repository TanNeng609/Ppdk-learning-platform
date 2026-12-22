import { Request, Response } from 'express';

/**
 * Module 1: Auth & RBAC Controller (stub for SCR).
 * Owner: Saw Cheng Rui (SCR)
 */
export const authController = {
  async teacherLogin(_req: Request, res: Response): Promise<void> {
    res.status(501).json({ message: 'POST /api/auth/teacher/login - to be implemented by SCR' });
  },
  async listAvatars(_req: Request, res: Response): Promise<void> {
    res.status(501).json({ message: 'GET /api/auth/avatars - to be implemented by SCR' });
  },
  async childLogin(_req: Request, res: Response): Promise<void> {
    res.status(501).json({ message: 'POST /api/auth/child/login - to be implemented by SCR' });
  },
  async me(_req: Request, res: Response): Promise<void> {
    res.status(501).json({ message: 'GET /api/auth/me - to be implemented by SCR' });
  },
};
