import { createServer, Server as HttpServer } from 'node:http';
import { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import jwt from 'jsonwebtoken';
import { io as connect, Socket } from 'socket.io-client';
import type { Server } from 'socket.io';
import { ProgressUpdateEvent } from '@ppdk/database';
import { securityConfig } from '../../../config/securityConfig';
import { attachLiveUpdates, emitProgressUpdate } from '../notification';

const event: ProgressUpdateEvent = {
  childId: 'child-1',
  childName: 'Adam',
  activityId: 'act-1',
  activityTitle: 'Match the Animal: Cat',
  starsEarned: 3,
  accuracyScore: 100,
  completedAt: '2026-12-27T08:00:00.000Z',
};

const token = (sub: string, role: string, options: jwt.SignOptions = {}) =>
  jwt.sign({ sub, role, fullName: sub }, securityConfig.jwtSecret, options);

describe('Live updates', () => {
  let http: HttpServer;
  let live: Server;
  let sockets: Socket[];

  beforeEach(async () => {
    sockets = [];
    http = createServer();
    live = attachLiveUpdates(http);
    await new Promise<void>((resolve) => http.listen(0, '127.0.0.1', resolve));
  });

  afterEach(async () => {
    sockets.forEach((socket) => socket.disconnect());
    await live.close();
  });

  /** Resolves to 'connected', or to the reason the server refused the connection. */
  async function open(auth: Record<string, unknown>) {
    const { port } = http.address() as AddressInfo;
    const socket = connect(`http://127.0.0.1:${port}`, { auth, reconnection: false });
    sockets.push(socket);
    const received: ProgressUpdateEvent[] = [];
    socket.on('progress:update', (update) => received.push(update));
    const status = await new Promise<string>((resolve) => {
      socket.on('connect', () => resolve('connected'));
      socket.on('connect_error', (error) => resolve(error.message));
    });
    return { socket, received, status };
  }

  it("sends a child's update to their own teacher only", async () => {
    const mine = await open({ token: token('teacher-1', 'TEACHER') });
    const other = await open({ token: token('teacher-2', 'TEACHER') });
    expect([mine.status, other.status]).toEqual(['connected', 'connected']);

    emitProgressUpdate('teacher-1', event);
    // A later message to the other teacher proves the first one was not just slow to arrive.
    const arrived = [mine, other].map(
      ({ socket }) => new Promise<void>((resolve) => socket.once('done', () => resolve())),
    );
    live.emit('done');
    await Promise.all(arrived);

    expect(mine.received).toEqual([event]);
    expect(other.received).toEqual([]);
  });

  it.each([
    ['a child token', { token: token('child-1', 'CHILD') }, 'Forbidden'],
    ['no token', {}, 'Unauthorized'],
    ['an invalid token', { token: 'not-a-token' }, 'Unauthorized'],
    ['an expired token', { token: token('teacher-1', 'TEACHER', { expiresIn: -1 }) }, 'Unauthorized'],
  ])('refuses %s', async (_name, auth, reason) => {
    expect((await open(auth)).status).toBe(reason);
  });
});
