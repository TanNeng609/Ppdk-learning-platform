import type { Server as HttpServer } from 'node:http';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { JwtPayload, ProgressUpdateEvent } from '@ppdk/database';
import { appConfig } from '../../config/appConfig';
import { securityConfig } from '../../config/securityConfig';
import { logger } from '../utils/logger';

let io: Server | undefined;

const teacherRoom = (teacherId: string) => `teacher:${teacherId}`;

/**
 * Real-time notification service (Socket.IO room per teacher).
 * Only a teacher with a valid login token can connect, and the room comes from that token,
 * so a teacher can never listen to another teacher's children.
 * Owner: Luqmaan Hyder Bhat (LHB)
 */
export function attachLiveUpdates(httpServer: HttpServer): Server {
  const server = new Server(httpServer, { cors: { origin: appConfig.corsOrigin } });

  server.use((socket, next) => {
    try {
      const user = jwt.verify(socket.handshake.auth.token, securityConfig.jwtSecret) as JwtPayload;
      if (user.role !== 'TEACHER') return next(new Error('Forbidden'));
      socket.data.teacherId = user.sub;
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });
  server.on('connection', (socket) => {
    void socket.join(teacherRoom(socket.data.teacherId));
  });

  io = server;
  return server;
}

/** Tells the child's teacher about a finished activity. Does nothing if no teacher is connected. */
export function emitProgressUpdate(teacherId: string, event: ProgressUpdateEvent): void {
  io?.to(teacherRoom(teacherId)).emit('progress:update', event);
  logger.info('Progress update sent', { teacherId, childId: event.childId });
}
