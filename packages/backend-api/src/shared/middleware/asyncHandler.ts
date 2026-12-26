import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from './requireAuth';

type AsyncRoute = (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>;

/**
 * Express 4 ignores rejected promises, so an unhandled database error would stop the whole API.
 * Wrap every async controller with this to send the error to errorHandler instead.
 */
export function asyncHandler(route: AsyncRoute) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    route(req, res, next).catch(next);
  };
}
