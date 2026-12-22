import { ProgressUpdateEvent } from '@ppdk/database';
import { logger } from '../utils/logger';

/**
 * Real-time notification service (Socket.IO room per teacher).
 * Owner: Luqmaan Hyder Bhat (LHB)
 */
export function emitProgressUpdate(teacherId: string, event: ProgressUpdateEvent): void {
  logger.info('emitProgressUpdate stub invoked', { teacherId, childId: event.childId });
}
