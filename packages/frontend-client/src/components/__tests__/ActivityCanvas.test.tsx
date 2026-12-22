// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { LearningActivityDTO } from '@ppdk/database';
import { ActivityCanvas } from '../ActivityCanvas';
import { registerFrontendActivityPlugin } from '../../child-arena/activities/registry';

describe('ActivityCanvas', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('dynamically renders the LITERACY plugin for valid activity content', () => {
    const activity: LearningActivityDTO = {
      id: 'act-lit-1',
      type: 'LITERACY',
      title: 'Match the Animal: Cat',
      difficultyLevel: 1,
      audioPromptUrl: 'audio-prompts/tap-cat.mp3',
      visualAssetUrl: 'flashcards-svg/cat.svg',
      content: {
        promptWord: 'CAT',
        spokenInstruction: 'Tap the picture of the cat!',
        options: [
          { id: 'opt-cat', label: 'Cat', imageUrl: 'flashcards-svg/cat.svg' },
          { id: 'opt-dog', label: 'Dog', imageUrl: 'flashcards-svg/dog.svg' },
        ],
        correctOptionId: 'opt-cat',
      },
    };

    act(() => {
      root.render(<ActivityCanvas activity={activity} onComplete={vi.fn()} />);
    });

    expect(container.textContent).toContain('CAT');
    expect(container.textContent).toContain('Cat');
    expect(container.textContent).toContain('Dog');
  });

  it('renders a graceful alert for unsupported activity types', () => {
    const activity: LearningActivityDTO = {
      id: 'act-unknown',
      type: 'UNKNOWN_TYPE',
      title: 'Mystery Activity',
      difficultyLevel: 1,
      audioPromptUrl: '',
      visualAssetUrl: '',
      content: { foo: 'bar' },
    };

    act(() => {
      root.render(<ActivityCanvas activity={activity} onComplete={vi.fn()} />);
    });

    const alert = container.querySelector('[role="alert"]');
    expect(alert).not.toBeNull();
    expect(alert?.textContent).toContain('Unsupported activity type: UNKNOWN_TYPE');
  });

  it('renders a graceful alert for invalid or empty activity content', () => {
    const activity: LearningActivityDTO = {
      id: 'act-bad-content',
      type: 'LITERACY',
      title: 'Broken Literacy Activity',
      difficultyLevel: 1,
      audioPromptUrl: '',
      visualAssetUrl: '',
      content: {},
    };

    act(() => {
      root.render(<ActivityCanvas activity={activity} onComplete={vi.fn()} />);
    });

    const alert = container.querySelector('[role="alert"]');
    expect(alert).not.toBeNull();
    expect(alert?.textContent).toContain('Invalid activity content');
  });

  it('evaluates answer and invokes onComplete callback when plugin calls onAnswer', () => {
    registerFrontendActivityPlugin(
      {
        type: 'CANVAS_CALLBACK_TEST',
        Component: ({ onAnswer }) => (
          <button type="button" onClick={() => onAnswer({ choice: 'ok' })}>
            Submit Answer
          </button>
        ),
        evaluate: (_content, answer: { choice: string }) => ({
          correct: answer.choice === 'ok',
          accuracy: answer.choice === 'ok' ? 100 : 0,
        }),
        media: () => [],
      },
      { overwrite: true },
    );

    const onComplete = vi.fn();
    const activity: LearningActivityDTO = {
      id: 'act-cb-1',
      type: 'CANVAS_CALLBACK_TEST',
      title: 'Callback Test',
      difficultyLevel: 1,
      audioPromptUrl: '',
      visualAssetUrl: '',
      content: { prompt: 'Tap' },
    };

    act(() => {
      root.render(<ActivityCanvas activity={activity} onComplete={onComplete} />);
    });

    const button = container.querySelector('button');
    expect(button).not.toBeNull();

    act(() => {
      button?.click();
    });

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({
        correct: true,
        accuracy: 100,
        durationSec: expect.any(Number),
      }),
    );
  });

  it('catches crashing plugin in CanvasErrorBoundary and recovers when switching to a valid activity', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    registerFrontendActivityPlugin(
      {
        type: 'CRASHING_PLUGIN',
        Component: () => {
          throw new Error('Simulated plugin crash');
        },
        evaluate: () => ({ correct: false, accuracy: 0 }),
        media: () => [],
      },
      { overwrite: true },
    );

    const crashingActivity: LearningActivityDTO = {
      id: 'act-crash',
      type: 'CRASHING_PLUGIN',
      title: 'Crashing Activity',
      difficultyLevel: 1,
      audioPromptUrl: '',
      visualAssetUrl: '',
      content: { prompt: 'Crash' },
    };

    const validActivity: LearningActivityDTO = {
      id: 'act-lit-recover',
      type: 'LITERACY',
      title: 'Recovery Activity',
      difficultyLevel: 1,
      audioPromptUrl: '',
      visualAssetUrl: '',
      content: {
        promptWord: 'CAT',
        spokenInstruction: 'Tap the cat!',
        options: [{ id: 'opt-cat', label: 'Cat', imageUrl: 'flashcards-svg/cat.svg' }],
        correctOptionId: 'opt-cat',
      },
    };

    act(() => {
      root.render(<ActivityCanvas activity={crashingActivity} onComplete={vi.fn()} />);
    });

    const alert = container.querySelector('[role="alert"]');
    expect(alert).not.toBeNull();
    expect(alert?.textContent).toContain('Unable to display this activity');

    act(() => {
      root.render(<ActivityCanvas activity={validActivity} onComplete={vi.fn()} />);
    });

    expect(container.querySelector('[role="alert"]')).toBeNull();
    expect(container.textContent).toContain('CAT');

    consoleErrorSpy.mockRestore();
  });
});
