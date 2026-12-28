// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpClient } from '../../api-client/HttpClient';
import { TeacherDashboardPage } from '../TeacherDashboardPage';

vi.mock('socket.io-client', () => ({
  io: () => ({ on: vi.fn(), off: vi.fn(), disconnect: vi.fn() }),
}));

describe('TeacherDashboardPage', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.body.appendChild(document.createElement('div'));
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.restoreAllMocks();
  });

  it('offers a retry after an error, then lists the class with links to each plan', async () => {
    const get = vi.spyOn(HttpClient, 'get').mockRejectedValueOnce(new Error('offline'));
    await act(async () => {
      root.render(
        <MemoryRouter>
          <TeacherDashboardPage />
        </MemoryRouter>,
      );
    });
    expect(container.querySelector('[role="alert"]')).not.toBeNull();

    get.mockResolvedValue({
      children: [
        {
          userId: 'child-1',
          fullName: 'Adam',
          avatarIconUrl: 'avatars/cat.svg',
          assignments: [{ activityId: 'act-1', difficultyLevel: 1 }],
          sensoryPref: { soundOn: true, reducedMotion: false },
        },
      ],
    });
    await act(async () => container.querySelector('button')!.click());

    expect(container.querySelector('[role="alert"]')).toBeNull();
    expect(container.querySelector('li')?.textContent).toContain('1 activity');
    expect(Array.from(container.querySelectorAll('li a'), (a) => a.getAttribute('href'))).toEqual([
      '/teacher/children/child-1/progress',
      '/teacher/children/child-1/plan',
    ]);
  });
});
