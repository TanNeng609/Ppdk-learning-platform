// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LiveNotice } from '../LiveNotice';
import { useLiveUpdates } from '../useLiveUpdates';

const { io, socket, handlers } = vi.hoisted(() => {
  const handlers: Record<string, (payload?: unknown) => void> = {};
  const socket = {
    active: true,
    on: (name: string, handler: (payload?: unknown) => void) => (handlers[name] = handler),
    off: vi.fn(),
    disconnect: vi.fn(),
  };
  return { io: vi.fn((..._args: unknown[]) => socket), socket, handlers };
});
vi.mock('socket.io-client', () => ({ io }));

const event = (childId: string, childName: string) => ({
  childId,
  childName,
  activityTitle: 'Match the Cat',
  starsEarned: 1,
});

describe('useLiveUpdates', () => {
  let container: HTMLDivElement;
  let root: Root;
  const reload = vi.fn();

  const Page: React.FC<{ childId?: string }> = ({ childId }) => (
    <LiveNotice {...useLiveUpdates({ reload, childId })} />
  );
  const open = (childId?: string) => act(() => root.render(<Page childId={childId} />));
  const receive = (name: string, payload?: unknown) => act(() => handlers[name](payload));

  beforeEach(() => {
    vi.clearAllMocks();
    socket.active = true;
    localStorage.setItem('ppdk_token', 'teacher-token');
    container = document.body.appendChild(document.createElement('div'));
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
  });

  it('connects to the API address without /api, using the login token', () => {
    open();
    const [address, options] = io.mock.calls[0] as [
      string,
      { auth: (send: (data: unknown) => void) => void },
    ];
    expect(address).toBe('http://localhost:4000');
    const send = vi.fn();
    options.auth(send);
    expect(send).toHaveBeenCalledWith({ token: 'teacher-token' });
  });

  it('reloads when a child finishes, and again after a reconnect', () => {
    open();
    receive('connect');
    receive('progress:update', event('child-1', 'Adam'));
    expect(reload).toHaveBeenCalledTimes(2);
    expect(container.textContent).toContain('Adam finished Match the Cat and earned 1 star.');

    receive('disconnect');
    expect(container.textContent).toContain('Reconnecting');
    receive('connect');
    expect(reload).toHaveBeenCalledTimes(3);
    expect(container.textContent).toContain('Live updates on');
  });

  it("ignores other children on one child's page", () => {
    open('child-1');
    receive('progress:update', event('child-2', 'Siti'));
    expect(reload).not.toHaveBeenCalled();
    expect(container.textContent).not.toContain('Siti');
  });

  it('asks for a new login when the server refuses the token', () => {
    open();
    socket.active = false;
    receive('connect_error');
    expect(container.textContent).toContain('log in again');
  });

  it('disconnects when the teacher leaves the page', () => {
    open();
    act(() => root.render(null));
    expect(socket.disconnect).toHaveBeenCalledTimes(1);
  });
});
