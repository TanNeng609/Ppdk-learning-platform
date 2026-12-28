// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpClient, HttpError } from '../../api-client/HttpClient';
import { ChildProgressPage } from '../ChildProgressPage';

vi.mock('socket.io-client', () => ({
  io: () => ({ on: vi.fn(), off: vi.fn(), disconnect: vi.fn() }),
}));

describe('ChildProgressPage', () => {
  let container: HTMLDivElement;
  let root: Root;

  const open = () =>
    act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/teacher/children/child-1/progress']}>
          <Routes>
            <Route path="/teacher/children/:id/progress" element={<ChildProgressPage />} />
          </Routes>
        </MemoryRouter>,
      );
    });

  beforeEach(() => {
    container = document.body.appendChild(document.createElement('div'));
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.restoreAllMocks();
  });

  it('shows totals, every skill, the latest activities and badges', async () => {
    const get = vi.spyOn(HttpClient, 'get').mockResolvedValue({
      userId: 'child-1',
      fullName: 'Adam',
      avatarIconUrl: 'avatars/cat.svg',
      attempts: 2,
      stars: 5,
      averageAccuracy: 75,
      timeSec: 90,
      lastActiveAt: '2026-12-20T08:00:00.000Z',
      skills: [
        { type: 'LITERACY', attempts: 2, stars: 5, averageAccuracy: 75, timeSec: 90 },
        { type: 'NUMERACY', attempts: 0, stars: 0, averageAccuracy: null, timeSec: 0 },
      ],
      recentAttempts: [
        {
          id: 'attempt-1',
          activityTitle: 'Match the Cat',
          accuracyScore: 100,
          durationSec: 40,
          starsEarned: 3,
          completedAt: '2026-12-20T08:00:00.000Z',
        },
      ],
      badges: [
        {
          badgeId: 'b1',
          badgeTitle: 'Bright Learner',
          badgeGraphicUrl: 'b.svg',
          unlockedAt: '2026-12-20T08:00:00.000Z',
        },
      ],
    });
    await open();

    expect(get).toHaveBeenCalledWith('/teacher/analytics/children/child-1');
    const text = container.textContent;
    expect(text).toContain("Adam's progress");
    expect(text).toContain('Played 2 times, 2 min');
    expect(container.querySelector('.chart')?.textContent).toMatch(/75%.*Not started/);
    expect(container.querySelector('tbody')?.textContent).toContain('Match the Cat');
    expect(text).toContain('Bright Learner');
  });

  it('explains when the child is not in the class', async () => {
    vi.spyOn(HttpClient, 'get').mockRejectedValue(new HttpError(404, 'Not Found'));
    await open();
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('not in your class');
  });
});
