// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ChildBoardPage } from '../ChildBoardPage';
import { HttpClient } from '../../api-client/HttpClient';

describe('ChildBoardPage', () => {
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

  it('shows loading state then renders assigned activities with difficulty and illustrations from backend', async () => {
    localStorage.setItem('ppdk_token', 'fake-child-jwt');

    let resolvePromise!: (value: { activities: unknown[] }) => void;
    const pending = new Promise<{ activities: unknown[] }>((res) => {
      resolvePromise = res;
    });

    vi.spyOn(HttpClient, 'get').mockReturnValue(pending);

    await act(async () => {
      root.render(
        <MemoryRouter>
          <ChildBoardPage />
        </MemoryRouter>,
      );
    });

    expect(container.textContent).toContain('Loading your learning activities');

    await act(async () => {
      resolvePromise({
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
        ],
      });
    });

    expect(container.textContent).toContain('Match the Animal: Cat');
    expect(container.textContent).toContain('Level 3');
    expect(container.textContent).toContain('LITERACY');
    const img = container.querySelector('img');
    expect(img?.getAttribute('src')).toBe('/assets/flashcards-svg/cat.svg');
  });

  it('renders empty state when child has no assigned activities', async () => {
    localStorage.setItem('ppdk_token', 'fake-child-jwt');
    vi.spyOn(HttpClient, 'get').mockResolvedValue({ activities: [] });

    await act(async () => {
      root.render(
        <MemoryRouter>
          <ChildBoardPage />
        </MemoryRouter>,
      );
    });

    expect(container.textContent).toContain('No activities assigned yet');
  });

  it('renders error state and retries when Try Again is clicked', async () => {
    localStorage.setItem('ppdk_token', 'fake-child-jwt');
    const getSpy = vi
      .spyOn(HttpClient, 'get')
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({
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

    await act(async () => {
      root.render(
        <MemoryRouter>
          <ChildBoardPage />
        </MemoryRouter>,
      );
    });

    expect(container.textContent).toContain('Could not load activities');
    expect(container.textContent).toContain('Network error');

    const retryBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Try Again'),
    );
    expect(retryBtn).toBeDefined();

    await act(async () => {
      retryBtn?.click();
    });

    expect(getSpy).toHaveBeenCalledTimes(2);
    expect(container.textContent).toContain('Match the Fruit: Apple');
  });

  it('persists sensory preference toggles (sound and reduced motion)', async () => {
    await act(async () => {
      root.render(
        <MemoryRouter>
          <ChildBoardPage />
        </MemoryRouter>,
      );
    });

    const soundBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Sound:'),
    );
    const motionBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Motion:'),
    );

    await act(async () => {
      soundBtn?.click();
      motionBtn?.click();
    });

    const saved = JSON.parse(localStorage.getItem('ppdk_sensory_pref') ?? '{}');
    expect(saved).toEqual({ soundOn: false, reducedMotion: true });
  });
});
