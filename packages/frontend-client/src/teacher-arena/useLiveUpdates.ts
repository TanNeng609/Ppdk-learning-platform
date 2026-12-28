import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { ProgressUpdateEvent } from '@ppdk/database';
import { API_BASE } from '../api-client/HttpClient';
import { getStoredToken } from '../pages/visual-login/authSession';

/** 'refused' means the login has ended, so trying again will not help. */
export type LiveStatus = 'connecting' | 'live' | 'offline' | 'refused';

interface Options {
  /** Loads the page's data again. Must keep the same identity between renders. */
  reload?: () => void;
  /** Only listen for this child. */
  childId?: string;
}

/**
 * UC6: listens for finished activities while the page is open.
 * It also reloads on every connection, because updates sent while disconnected are not repeated.
 * Owner: Numaan Hussain Suhaff (NHS)
 */
export function useLiveUpdates({ reload, childId }: Options = {}) {
  const [status, setStatus] = useState<LiveStatus>('connecting');
  const [latest, setLatest] = useState<ProgressUpdateEvent | null>(null);

  useEffect(() => {
    setStatus('connecting');
    setLatest(null);

    // The live server is at the API address without /api.
    const socket = io(new URL(API_BASE, window.location.href).origin, {
      auth: (send) => send({ token: getStoredToken() }),
      forceNew: true,
    });
    socket.on('connect', () => {
      setStatus('live');
      reload?.();
    });
    socket.on('disconnect', () => setStatus('offline'));
    // The socket stays active while it is still trying, and stops when the server refuses the login.
    socket.on('connect_error', () => setStatus(socket.active ? 'offline' : 'refused'));
    socket.on('progress:update', (event: ProgressUpdateEvent) => {
      if (childId && event.childId !== childId) return;
      setLatest(event);
      reload?.();
    });

    return () => {
      socket.off();
      socket.disconnect();
    };
  }, [reload, childId]);

  return { status, latest };
}
