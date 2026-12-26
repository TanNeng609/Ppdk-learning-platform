import { NextFunction, Request, Response } from 'express';
import { logger } from '../utils/logger';

/** Last middleware in app.ts: logs the error and returns JSON without leaking details. */
export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  // Errors raised by Express itself (e.g. malformed JSON) carry a 4xx status.
  const status = (err as { status?: number } | null)?.status;
  if (status && status >= 400 && status < 500) {
    res.status(status).json({ error: 'BadRequest', message: 'Invalid request' });
    return;
  }

  logger.error('Unhandled request error', {
    method: req.method,
    path: req.path,
    reason: err instanceof Error ? err.message : String(err),
  });
  res.status(500).json({ error: 'InternalServerError', message: 'Something went wrong' });
}
