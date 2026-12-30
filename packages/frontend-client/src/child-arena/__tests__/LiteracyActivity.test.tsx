// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { LiteracyActivity } from '../activities/literacy-communication/LiteracyActivity';
import { evaluateLiteracyAnswer } from '../activities/literacy-communication/literacy.evaluate';
import { LiteracyActivityContent } from '../activities/literacy-communication/literacy.types';
import { ActivityPage } from '../ActivityPage';
import { HttpClient } from '../../api-client/HttpClient';
import { OfflineSync } from '../../api-client/OfflineSync';
import { queueManager } from '../../offline-queue/queueManager';

describe('LiteracyActivity & ActivityPage', () => {
  let container: HTMLDivElement;
  let root: Root;

  const multiQuestionContent: LiteracyActivityContent = {
    promptWord: 'CAT',
    spokenInstruction: 'Tap the cat!',
    options: [
      { id: 'opt-cat', label: 'Cat', imageUrl: 'flashcards-svg/cat.svg' },
      { id: 'opt-dog', label: 'Dog', imageUrl: 'flashcards-svg/dog.svg' },
    ],
    correctOptionId: 'opt-cat',
    questions: [
      {
        promptWord: 'CAT',
        spokenInstruction: 'Tap the cat!',
        options: [
          { id: 'opt-cat', label: 'Cat', imageUrl: 'flashcards-svg/cat.svg' },
          { id: 'opt-dog', label: 'Dog', imageUrl: 'flashcards-svg/dog.svg' },
        ],
        correctOptionId: 'opt-cat',
      },
      {
        promptWord: 'BIRD',
        spokenInstruction: 'Tap the bird!',
        options: [
          { id: 'opt-bird', label: 'Bird', imageUrl: 'flashcards-svg/bird.svg' },
          { id: 'opt-dog', label: 'Dog', imageUrl: 'flashcards-svg/dog.svg' },
        ],
        correctOptionId: 'opt-bird',
      },
    ],
  };

  beforeEach(() => {
    vi.useFakeTimers();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    localStorage.clear();

    // Mock Web Speech API
    Object.defineProperty(window, 'speechSynthesis', {
      writable: true,
      value: {
        cancel: vi.fn(),
        speak: vi.fn(),
      },
    });
    (globalThis as unknown as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance =
      function MockUtterance(this: { text: string; rate: number }, text: string) {
        this.text = text;
        this.rate = 1;
      };
  });

  afterEach(() => {
    vi.useRealTimers();
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.restoreAllMocks();
  });

  it('evaluates multi-question answers accurately (100%, 50%, 0%)', () => {
    expect(
      evaluateLiteracyAnswer(multiQuestionContent, {
        answers: [{ selectedOptionId: 'opt-cat' }, { selectedOptionId: 'opt-bird' }],
      }),
    ).toEqual({ correct: true, accuracy: 100 });

    expect(
      evaluateLiteracyAnswer(multiQuestionContent, {
        answers: [{ selectedOptionId: 'opt-cat' }, { selectedOptionId: 'opt-dog' }],
      }),
    ).toEqual({ correct: false, accuracy: 50 });

    expect(
      evaluateLiteracyAnswer(multiQuestionContent, {
        answers: [{ selectedOptionId: 'opt-dog' }, { selectedOptionId: 'opt-dog' }],
      }),
    ).toEqual({ correct: false, accuracy: 0 });
  });

  it('replays spoken audio when Listen button is clicked and respects soundOn=false', () => {
    act(() => {
      root.render(<LiteracyActivity content={multiQuestionContent} onAnswer={vi.fn()} />);
    });

    const speakSpy = window.speechSynthesis.speak as ReturnType<typeof vi.fn>;
    expect(speakSpy).toHaveBeenCalledTimes(1);

    const replayBtn = container.querySelector('button[aria-label="Replay spoken instruction"]');
    act(() => {
      (replayBtn as HTMLButtonElement)?.click();
    });
    expect(speakSpy).toHaveBeenCalledTimes(2);

    // Now test soundOn: false
    localStorage.setItem(
      'ppdk_sensory_pref',
      JSON.stringify({ soundOn: false, reducedMotion: true }),
    );
    speakSpy.mockClear();

    act(() => {
      root.render(
        <LiteracyActivity
          content={{ ...multiQuestionContent, promptWord: 'APPLE' }}
          onAnswer={vi.fn()}
        />,
      );
    });

    const replayBtnMuted = container.querySelector(
      'button[aria-label="Replay spoken instruction"]',
    );
    act(() => {
      (replayBtnMuted as HTMLButtonElement)?.click();
    });
    expect(speakSpy).not.toHaveBeenCalled();
  });

  it('progresses through multiple questions and prevents duplicate final submissions', () => {
    const onAnswer = vi.fn();

    act(() => {
      root.render(<LiteracyActivity content={multiQuestionContent} onAnswer={onAnswer} />);
    });

    expect(container.textContent).toContain('Question 1 of 2');

    // Answer Q1
    const catBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Cat'),
    );
    act(() => {
      catBtn?.click();
    });
    act(() => {
      vi.advanceTimersByTime(400);
    });

    expect(container.textContent).toContain('Question 2 of 2');
    expect(container.textContent).toContain('BIRD');

    // Rapid double-click on Q2 option
    const birdBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Bird'),
    );
    act(() => {
      birdBtn?.click();
      birdBtn?.click();
    });
    act(() => {
      vi.advanceTimersByTime(400);
    });

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith({
      answers: [{ selectedOptionId: 'opt-cat' }, { selectedOptionId: 'opt-bird' }],
    });
  });

  it('ActivityPage posts attempt with duration and falls back to offline queue on failure', async () => {
    vi.spyOn(OfflineSync, 'flush').mockResolvedValue();
    localStorage.setItem('ppdk_user', JSON.stringify({ id: 'child-1', role: 'CHILD' }));
    localStorage.setItem('ppdk_token', `header.${btoa(JSON.stringify({ sub: 'child-1', role: 'CHILD' }))}.signature`);

    vi.spyOn(HttpClient, 'get').mockResolvedValue({
      activity: {
        id: 'act-lit-2',
        type: 'LITERACY',
        title: 'Match the Fruit: Apple',
        difficultyLevel: 1,
        audioPromptUrl: '',
        visualAssetUrl: 'flashcards-svg/apple.svg',
        content: {
          promptWord: 'APPLE',
          spokenInstruction: 'Tap the apple!',
          options: [{ id: 'opt-apple', label: 'Apple', imageUrl: 'flashcards-svg/apple.svg' }],
          correctOptionId: 'opt-apple',
        },
      },
    });

    const postSpy = vi
      .spyOn(HttpClient, 'post')
      .mockRejectedValueOnce(new TypeError('Network unavailable'));
    const enqueueSpy = vi.spyOn(queueManager, 'enqueue').mockResolvedValue();
    vi.spyOn(queueManager, 'getAll').mockImplementation(async () => {
      const lastCall = postSpy.mock.calls[0]?.[1] as { id: string } | undefined;
      return lastCall
        ? [
            {
              id: lastCall.id,
              activityId: 'act-lit-2',
              accuracyScore: 100,
              durationSec: 1,
              completedAt: new Date().toISOString(),
              syncedFromOffline: true,
            },
          ]
        : [];
    });

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/child/activity/act-lit-2']}>
          <Routes>
            <Route path="/child/activity/:id" element={<ActivityPage />} />
          </Routes>
        </MemoryRouter>,
      );
    });

    const appleBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Apple'),
    );

    await act(async () => {
      appleBtn?.click();
      vi.advanceTimersByTime(400);
    });

    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(postSpy).toHaveBeenCalledWith(
      '/attempts',
      expect.objectContaining({
        activityId: 'act-lit-2',
        accuracyScore: 100,
        durationSec: expect.any(Number),
      }),
    );
    expect(enqueueSpy).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain('Great Job!');
    expect(container.textContent).toContain('Score: 100%');
    expect(container.textContent).toContain('Save pending: queued locally');
  });

  it('ActivityPage shows the stars at once, then the new badge when the server replies', async () => {
    localStorage.setItem('ppdk_token', 'child-token');
    vi.spyOn(HttpClient, 'get').mockResolvedValue({
      activity: {
        id: 'act-1',
        type: 'LITERACY',
        title: 'Cat',
        content: { ...multiQuestionContent, questions: undefined },
      },
    });
    let reply: (reward: unknown) => void = () => {};
    vi.spyOn(HttpClient, 'post').mockReturnValue(new Promise((resolve) => (reply = resolve)));

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/child/activity/act-1']}>
          <Routes>
            <Route path="/child/activity/:id" element={<ActivityPage />} />
          </Routes>
        </MemoryRouter>,
      );
    });
    await act(async () => {
      Array.from(container.querySelectorAll('button'))
        .find((b) => b.textContent?.includes('Cat'))!
        .click();
      vi.advanceTimersByTime(400);
    });
    expect(container.textContent).toContain('You earned 3 stars!');
    expect(container.textContent).not.toContain('New badge!');

    await act(async () =>
      reply({
        attemptId: 'a',
        starsEarned: 3,
        totalStars: 3,
        newlyUnlockedBadges: [{ badgeId: 'b', badgeTitle: 'First Star Explorer', badgeGraphicUrl: 'b.svg' }],
      }),
    );
    expect(container.textContent).toContain('New badge!First Star Explorer');
  });

  it('ActivityPage does not submit attempts in Demo Preview Mode and returns to /child on Continue', async () => {
    const postSpy = vi.spyOn(HttpClient, 'post');

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/child/activity/act-lit-2']}>
          <Routes>
            <Route path="/child" element={<div>Child Board Home</div>} />
            <Route path="/child/activity/:id" element={<ActivityPage />} />
          </Routes>
        </MemoryRouter>,
      );
    });

    // Pick wrong option (Banana instead of Apple -> 0% accuracy -> 1 star)
    const bananaBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Banana'),
    );

    await act(async () => {
      bananaBtn?.click();
      vi.advanceTimersByTime(400);
    });

    expect(postSpy).not.toHaveBeenCalled();
    expect(container.textContent).toContain('Score: 0%');
    expect(container.textContent).toContain('Demo Preview: attempt not saved');
    expect(container.textContent).toContain('Great Job!');

    const continueBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Continue'),
    );
    await act(async () => {
      continueBtn?.click();
    });

    expect(container.textContent).toContain('Child Board Home');
  });
});
