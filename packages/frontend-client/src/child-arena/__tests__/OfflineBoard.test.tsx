// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HttpClient, HttpError } from '../../api-client/HttpClient';
import { activityCache } from '../../offline-queue/activityCache';
import { ActivityPage } from '../ActivityPage';
import { ChildBoardPage, DEMO_FALLBACK_ACTIVITIES } from '../ChildBoardPage';

function login(childId: string) {
  localStorage.setItem('ppdk_user', JSON.stringify({ id: childId, role: 'CHILD' }));
  localStorage.setItem(
    'ppdk_token',
    `header.${btoa(JSON.stringify({ sub: childId, role: 'CHILD' }))}.signature`,
  );
}

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('offline activity cache', () => {
  it('stores separate lists for each child', async () => {
    await activityCache.save('offline-child-a', [DEMO_FALLBACK_ACTIVITIES[0]]);
    await activityCache.save('offline-child-b', [DEMO_FALLBACK_ACTIVITIES[1]]);
    expect(await activityCache.read('offline-child-a')).toEqual([DEMO_FALLBACK_ACTIVITIES[0]]);
    expect(await activityCache.read('offline-child-b')).toEqual([DEMO_FALLBACK_ACTIVITIES[1]]);
    expect(await activityCache.read('offline-child-c')).toBeUndefined();
  });

  it('shows only the signed-in child’s cached board on network failure', async () => {
    login('child-a');
    vi.spyOn(HttpClient, 'get').mockRejectedValue(new TypeError('Network unavailable'));
    const read = vi.spyOn(activityCache, 'read').mockResolvedValue([DEMO_FALLBACK_ACTIVITIES[0]]);
    const container = document.createElement('div');
    const root = createRoot(container);
    await act(async () => {
      root.render(
        <MemoryRouter>
          <ChildBoardPage />
        </MemoryRouter>,
      );
    });
    expect(read).toHaveBeenCalledWith('child-a');
    expect(container.textContent).toContain('Match the Animal: Cat');
    act(() => root.unmount());
  });

  it('saves an online activity list for the signed-in child', async () => {
    login('child-a');
    vi.spyOn(HttpClient, 'get').mockImplementation(async (path) => {
      if (path === '/children/me/activities') return { activities: [DEMO_FALLBACK_ACTIVITIES[0]] };
      if (path === '/children/me/rewards') return { totalStars: 0, badges: [] };
      return {};
    });
    const save = vi.spyOn(activityCache, 'save').mockResolvedValue();
    const container = document.createElement('div');
    const root = createRoot(container);
    await act(async () => {
      root.render(
        <MemoryRouter>
          <ChildBoardPage />
        </MemoryRouter>,
      );
    });
    expect(save).toHaveBeenCalledWith('child-a', [DEMO_FALLBACK_ACTIVITIES[0]]);
    act(() => root.unmount());
  });

  it('does not show cached activities after an authorization failure', async () => {
    login('child-a');
    vi.spyOn(HttpClient, 'get').mockRejectedValue(new HttpError(401, 'Unauthorized'));
    const read = vi.spyOn(activityCache, 'read');
    const container = document.createElement('div');
    const root = createRoot(container);
    await act(async () => {
      root.render(
        <MemoryRouter>
          <ChildBoardPage />
        </MemoryRouter>,
      );
    });
    expect(read).not.toHaveBeenCalled();
    expect(container.textContent).toContain('Could not load activities');
    act(() => root.unmount());
  });

  it('restores an activity after a direct offline reload', async () => {
    login('child-a');
    vi.spyOn(HttpClient, 'get').mockRejectedValue(new TypeError('Network unavailable'));
    vi.spyOn(activityCache, 'read').mockResolvedValue([DEMO_FALLBACK_ACTIVITIES[0]]);
    const container = document.createElement('div');
    const root = createRoot(container);
    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/child/activity/act-lit-1']}>
          <Routes>
            <Route path="/child/activity/:id" element={<ActivityPage />} />
          </Routes>
        </MemoryRouter>,
      );
    });
    expect(container.textContent).toContain('CAT');
    act(() => root.unmount());
  });
});
