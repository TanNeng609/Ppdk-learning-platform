// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ChildBoardPage, getFriendlyActivityTypeName } from '../ChildBoardPage';
import { rewardProgress } from '../RewardBar';
import { setSensoryPreference } from '../../utils/sensoryPref';
import { saveAuthSession, saveAvatar } from '../../pages/visual-login/authSession';
import { HttpClient } from '../../api-client/HttpClient';

describe('ChildBoardPage (Mocked API Unit Tests)', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    localStorage.clear();
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.restoreAllMocks();
  });

  it('maps technical activity types to child-friendly display names', () => {
    expect(getFriendlyActivityTypeName('LITERACY')).toBe('Words & Matching');
    expect(getFriendlyActivityTypeName('NUMERACY')).toBe('Counting & Numbers');
    expect(getFriendlyActivityTypeName('SOCIAL')).toBe('Feelings & Habits');
    expect(getFriendlyActivityTypeName('SHAPE_MATCHING')).toBe('Shape Matching');
  });

  it('shows loading state then renders assigned activities, friendly labels, and rewards', async () => {
    localStorage.setItem('ppdk_token', 'fake-child-jwt');

    let resolveActivities!: (value: { activities: unknown[] }) => void;
    const pendingActivities = new Promise<{ activities: unknown[] }>((res) => {
      resolveActivities = res;
    });

    vi.spyOn(HttpClient, 'get').mockImplementation((path: string) => {
      if (path === '/children/me/activities') return pendingActivities;
      if (path === '/children/me/rewards') {
        return Promise.resolve({
          totalStars: 8,
          badges: [
            {
              badgeId: 'badge-1',
              badgeTitle: 'First Star Explorer',
              badgeGraphicUrl: 'reward-badges/first-star.svg',
              unlockedAt: '2026-12-26T00:00:00.000Z',
            },
            {
              badgeId: 'badge-2',
              badgeTitle: 'Bright Learner',
              badgeGraphicUrl: 'reward-badges/bright-learner.svg',
              unlockedAt: '2026-12-26T01:00:00.000Z',
            },
          ],
        });
      }
      return Promise.reject(new Error('501 Not Implemented'));
    });

    await act(async () => {
      root.render(
        <MemoryRouter>
          <ChildBoardPage />
        </MemoryRouter>,
      );
    });

    expect(container.textContent).toContain('Loading your learning activities');

    await act(async () => {
      resolveActivities({
        activities: [
          {
            assignmentId: 'assign-1',
            difficultyLevel: 3,
            assignedAt: '2026-12-22T00:00:00.000Z',
            activity: {
              id: 'act-lit-1',
              type: 'LITERACY',
              title: 'Match the Animal: Cat',
              difficultyLevel: 1,
              audioPromptUrl: 'audio-prompts/tap-cat.mp3',
              visualAssetUrl: 'flashcards-svg/cat.svg',
              content: {},
            },
          },
          {
            assignmentId: 'assign-2',
            difficultyLevel: 2,
            assignedAt: '2026-12-22T00:00:00.000Z',
            activity: {
              id: 'act-num-1',
              type: 'NUMERACY',
              title: 'Count the Stars (3)',
              difficultyLevel: 1,
              audioPromptUrl: '',
              visualAssetUrl: '',
              content: {},
            },
          },
        ],
      });
    });

    expect(container.textContent).toContain('Match the Animal: Cat');
    expect(container.textContent).toContain('Lv 3');
    expect(container.textContent).toContain('Words & Matching');
    expect(container.textContent).toContain('Counting & Numbers');
    expect(container.textContent).toContain('8 Stars');
    expect(container.textContent).toContain('First Star Explorer');
    expect(container.textContent).toContain('Bright Learner');
    const img = container.querySelector('article img');
    expect(img?.getAttribute('src')).toBe('/assets/flashcards-svg/cat.svg');
  });

  it.each([
    [0, 0, 'Earn 1 star to unlock your first badge!'],
    [1, 1, 'Earn 4 more stars to unlock your next badge!'],
    [4, 4, 'Earn 1 more star to unlock your next badge!'],
    [5, 5, 'Earn 5 more stars to unlock your next badge!'],
    [6, 1, 'Earn 4 more stars to unlock your next badge!'],
    [10, 5, 'Wow! You unlocked every badge!'],
    [27, 5, 'Wow! You unlocked every badge!'],
  ])('shows the right progress for %i stars', (stars, filled, message) => {
    expect(rewardProgress(stars)).toMatchObject({ filled, message });
  });

  it('greets the signed-in child with their picture, and Log Out signs them out', async () => {
    saveAuthSession('fake-child-jwt', { id: 'child-1', fullName: 'Adam', role: 'CHILD' });
    saveAvatar('child-1', 'avatars/cat.svg');
    vi.spyOn(HttpClient, 'get').mockRejectedValue(new Error('offline'));

    await act(async () => {
      root.render(
        <MemoryRouter>
          <ChildBoardPage />
        </MemoryRouter>,
      );
    });

    expect(container.querySelector('h1')?.textContent).toBe('Hi, Adam!');
    expect(container.querySelector('header img')?.getAttribute('src')).toBe(
      '/assets/avatars/cat.svg',
    );

    const logOut = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent === 'Log Out',
    );
    await act(async () => {
      logOut?.click();
    });
    expect(localStorage.getItem('ppdk_token')).toBeNull();
    expect(localStorage.getItem('ppdk_user')).toBeNull();
    expect(localStorage.getItem('ppdk_avatar')).toBeNull();
  });

  it('displays 0 Stars and friendly message when child has no earned badges', async () => {
    localStorage.setItem('ppdk_token', 'fake-child-jwt');

    vi.spyOn(HttpClient, 'get').mockImplementation((path: string) => {
      if (path === '/children/me/activities') return Promise.resolve({ activities: [] });
      if (path === '/children/me/rewards') {
        return Promise.resolve({ totalStars: 0, badges: [] });
      }
      return Promise.reject(new Error('501'));
    });

    await act(async () => {
      root.render(
        <MemoryRouter>
          <ChildBoardPage />
        </MemoryRouter>,
      );
    });

    expect(container.textContent).toContain('0 Stars');
    expect(container.textContent).toContain('Earn 1 star to unlock your first badge!');
    expect(container.textContent).toContain('No activities assigned yet');
  });

  it('keeps activities usable when rewards API fails', async () => {
    localStorage.setItem('ppdk_token', 'fake-child-jwt');

    vi.spyOn(HttpClient, 'get').mockImplementation((path: string) => {
      if (path === '/children/me/activities') {
        return Promise.resolve({
          activities: [
            {
              assignmentId: 'assign-1',
              difficultyLevel: 1,
              assignedAt: '2026-12-22T00:00:00.000Z',
              activity: {
                id: 'act-soc-1',
                type: 'SOCIAL',
                title: 'Pick the Happy Face',
                difficultyLevel: 1,
                audioPromptUrl: '',
                visualAssetUrl: '',
                content: {},
              },
            },
          ],
        });
      }
      return Promise.reject(new Error('Rewards service down'));
    });

    await act(async () => {
      root.render(
        <MemoryRouter>
          <ChildBoardPage />
        </MemoryRouter>,
      );
    });

    expect(container.textContent).toContain('Rewards are temporarily unavailable right now');
    expect(container.textContent).toContain('Pick the Happy Face');
    expect(container.textContent).toContain('Feelings & Habits');
  });

  it('applies sensoryPref from /auth/me when available and persists manual toggles', async () => {
    localStorage.setItem('ppdk_token', 'fake-child-jwt');

    vi.spyOn(HttpClient, 'get').mockImplementation((path: string) => {
      if (path === '/children/me/activities') return Promise.resolve({ activities: [] });
      if (path === '/children/me/rewards') return Promise.resolve({ totalStars: 0, badges: [] });
      if (path === '/auth/me') {
        return Promise.resolve({ sensoryPref: { soundOn: false, reducedMotion: true } });
      }
      return Promise.reject(new Error('Unknown'));
    });

    await act(async () => {
      root.render(
        <MemoryRouter>
          <ChildBoardPage />
        </MemoryRouter>,
      );
    });

    expect(container.textContent).toContain('Sound: Off');
    expect(container.textContent).toContain('Calm Mode: On');

    const soundBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Sound:'),
    );
    await act(async () => {
      soundBtn?.click();
    });

    const saved = JSON.parse(localStorage.getItem('ppdk_sensory_pref') ?? '{}');
    expect(saved).toEqual({ soundOn: true, reducedMotion: true });
  });

  it('keeps settings the child chose when the board opens again, until the next login', async () => {
    localStorage.setItem('ppdk_token', 'fake-child-jwt');
    let savedPref = { soundOn: true, reducedMotion: false };
    vi.spyOn(HttpClient, 'get').mockImplementation((path: string) => {
      if (path === '/auth/me') return Promise.resolve({ sensoryPref: savedPref });
      if (path === '/children/me/rewards') return Promise.resolve({ totalStars: 0, badges: [] });
      return Promise.resolve({ activities: [] });
    });
    const openBoard = (key: string) =>
      act(async () => {
        root.render(
          <MemoryRouter key={key}>
            <ChildBoardPage />
          </MemoryRouter>,
        );
      });
    const tap = (text: string) =>
      act(async () => {
        Array.from(container.querySelectorAll('button'))
          .find((b) => b.textContent?.includes(text))
          ?.click();
      });

    // A teacher's change shows on the next visit while the child has not chosen anything
    await openBoard('first');
    savedPref = { soundOn: false, reducedMotion: false };
    await openBoard('second');
    expect(container.textContent).toContain('Sound: Off');

    await tap('Calm Mode');
    await openBoard('third');
    expect(container.textContent).toContain('Calm Mode: On');
    expect(document.documentElement.dataset.calm).toBe('true');

    // Logging in starts again from the saved setting
    setSensoryPreference(savedPref);
    await openBoard('after login');
    expect(container.textContent).toContain('Calm Mode: Off');
  });

  it('shows Calm Mode as on when the tablet itself is set to reduce motion', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    try {
      localStorage.setItem('ppdk_token', 'fake-child-jwt');
      vi.spyOn(HttpClient, 'get').mockImplementation((path: string) =>
        path === '/auth/me'
          ? Promise.resolve({ sensoryPref: { soundOn: true, reducedMotion: false } })
          : Promise.reject(new Error('offline')),
      );
      await act(async () => {
        root.render(
          <MemoryRouter>
            <ChildBoardPage />
          </MemoryRouter>,
        );
      });
      const calm = Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Calm Mode'),
      );
      expect(calm?.textContent).toContain('Calm Mode: On');
      expect(calm?.disabled).toBe(true);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('renders error state and retries when Try Again is clicked', async () => {
    localStorage.setItem('ppdk_token', 'fake-child-jwt');
    let attempts = 0;

    vi.spyOn(HttpClient, 'get').mockImplementation((path: string) => {
      if (path === '/children/me/activities') {
        attempts += 1;
        if (attempts === 1) return Promise.reject(new Error('Network error'));
        return Promise.resolve({
          activities: [
            {
              assignmentId: 'assign-2',
              difficultyLevel: 2,
              assignedAt: '2026-12-22T00:00:00.000Z',
              activity: {
                id: 'act-lit-2',
                type: 'LITERACY',
                title: 'Match the Fruit: Apple',
                difficultyLevel: 1,
                audioPromptUrl: '',
                visualAssetUrl: 'flashcards-svg/apple.svg',
                content: {},
              },
            },
          ],
        });
      }
      if (path === '/children/me/rewards') return Promise.resolve({ totalStars: 1, badges: [] });
      return Promise.reject(new Error('501'));
    });

    await act(async () => {
      root.render(
        <MemoryRouter>
          <ChildBoardPage />
        </MemoryRouter>,
      );
    });

    expect(container.textContent).toContain('Could not load activities');
    const retryBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Try Again'),
    );

    await act(async () => {
      retryBtn?.click();
    });

    expect(container.textContent).toContain('Match the Fruit: Apple');
  });

  it('shows Demo Preview Mode without fabricated rewards when unauthenticated', async () => {
    const getSpy = vi.spyOn(HttpClient, 'get');

    await act(async () => {
      root.render(
        <MemoryRouter>
          <ChildBoardPage />
        </MemoryRouter>,
      );
    });

    expect(getSpy).not.toHaveBeenCalled();
    expect(container.textContent).toContain('Demo Preview Mode');
    expect(container.textContent).not.toContain('Total Stars');
    expect(container.textContent).toContain('Match the Animal: Cat');
  });

  it('replaces previous child rewards and activities when switching child accounts', async () => {
    localStorage.setItem('ppdk_token', 'child-1-jwt');

    vi.spyOn(HttpClient, 'get').mockImplementation((path: string) => {
      const token = localStorage.getItem('ppdk_token');
      if (path === '/children/me/activities') {
        return Promise.resolve({
          activities: [
            {
              assignmentId: token === 'child-1-jwt' ? 'a-1' : 'a-2',
              difficultyLevel: 1,
              assignedAt: '2026-12-22T00:00:00.000Z',
              activity: {
                id: token === 'child-1-jwt' ? 'act-1' : 'act-2',
                type: 'LITERACY',
                title: token === 'child-1-jwt' ? 'Adam Activity' : 'Siti Activity',
                difficultyLevel: 1,
                audioPromptUrl: '',
                visualAssetUrl: '',
                content: {},
              },
            },
          ],
        });
      }
      if (path === '/children/me/rewards') {
        return Promise.resolve(
          token === 'child-1-jwt'
            ? {
                totalStars: 5,
                badges: [
                  {
                    badgeId: 'b-adam',
                    badgeTitle: 'Adam Badge',
                    badgeGraphicUrl: '',
                    unlockedAt: '2026-12-26T00:00:00.000Z',
                  },
                ],
              }
            : { totalStars: 2, badges: [] },
        );
      }
      return Promise.reject(new Error('501'));
    });

    await act(async () => {
      root.render(
        <MemoryRouter key="child-1">
          <ChildBoardPage />
        </MemoryRouter>,
      );
    });

    expect(container.textContent).toContain('Adam Activity');
    expect(container.textContent).toContain('5 Stars');
    expect(container.textContent).toContain('Adam Badge');

    // Switch to child-2
    localStorage.setItem('ppdk_token', 'child-2-jwt');

    await act(async () => {
      root.render(
        <MemoryRouter key="child-2">
          <ChildBoardPage />
        </MemoryRouter>,
      );
    });

    expect(container.textContent).toContain('Siti Activity');
    expect(container.textContent).toContain('2 Stars');
    expect(container.textContent).not.toContain('Adam Activity');
    expect(container.textContent).not.toContain('Adam Badge');
  });

  it('ignores delayed API responses from an earlier child session after switching', async () => {
    localStorage.setItem('ppdk_token', 'child-1-jwt');

    let resolveSlowChild1Rewards!: (val: unknown) => void;
    const slowChild1Rewards = new Promise((res) => {
      resolveSlowChild1Rewards = res;
    });

    vi.spyOn(HttpClient, 'get').mockImplementation((path: string) => {
      const token = localStorage.getItem('ppdk_token');
      if (path === '/children/me/activities') {
        return Promise.resolve({ activities: [] });
      }
      if (path === '/children/me/rewards') {
        if (token === 'child-1-jwt') return slowChild1Rewards;
        return Promise.resolve({ totalStars: 2, badges: [] });
      }
      return Promise.reject(new Error('501'));
    });

    await act(async () => {
      root.render(
        <MemoryRouter key="c1">
          <ChildBoardPage />
        </MemoryRouter>,
      );
    });

    // Switch to child-2 before child-1's rewards resolve
    localStorage.setItem('ppdk_token', 'child-2-jwt');

    await act(async () => {
      root.render(
        <MemoryRouter key="c2">
          <ChildBoardPage />
        </MemoryRouter>,
      );
    });

    expect(container.textContent).toContain('2 Stars');

    // Now resolve slow child-1 rewards (99 stars) - must be ignored!
    await act(async () => {
      resolveSlowChild1Rewards({ totalStars: 99, badges: [] });
    });

    expect(container.textContent).toContain('2 Stars');
    expect(container.textContent).not.toContain('99 Stars');
  });
});
