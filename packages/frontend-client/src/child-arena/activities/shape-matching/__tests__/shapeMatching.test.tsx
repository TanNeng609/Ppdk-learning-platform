// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { LearningActivityDTO } from '@ppdk/database';
import { ActivityCanvas } from '../../../../components/ActivityCanvas';
import { getActivityPlugin } from '../../registry';
import { shapeMatchingPlugin } from '../index';

describe('Shape Matching Plugin (Modifiability Experiment)', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    vi.useFakeTimers();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    vi.useRealTimers();
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('is registered in the frontend registry and evaluates answers', () => {
    expect(getActivityPlugin('SHAPE_MATCHING')).toBeDefined();
    expect(
      shapeMatchingPlugin.evaluate(
        {
          targetShape: 'CIRCLE',
          spokenInstruction: 'Tap the circle!',
          options: [
            { id: 'CIRCLE', label: 'Circle' },
            { id: 'SQUARE', label: 'Square' },
            { id: 'TRIANGLE', label: 'Triangle' },
          ],
        },
        { selectedShape: 'CIRCLE' },
      ),
    ).toEqual({ correct: true, accuracy: 100 });
  });

  it('renders and completes inside ActivityCanvas without modifying other modules', () => {
    const onComplete = vi.fn();
    const activity: LearningActivityDTO = {
      id: 'exp-shape-1',
      type: 'SHAPE_MATCHING',
      title: 'Find the Triangle',
      difficultyLevel: 1,
      audioPromptUrl: '',
      visualAssetUrl: '',
      content: {
        targetShape: 'TRIANGLE',
        spokenInstruction: 'Tap the triangle!',
        options: [
          { id: 'CIRCLE', label: 'Circle' },
          { id: 'SQUARE', label: 'Square' },
          { id: 'TRIANGLE', label: 'Triangle' },
        ],
      },
    };

    act(() => {
      root.render(<ActivityCanvas activity={activity} onComplete={onComplete} />);
    });

    expect(container.textContent).toContain('TRIANGLE');
    const triangleBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Triangle'),
    );

    act(() => {
      triangleBtn?.click();
      vi.advanceTimersByTime(350);
    });

    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({ correct: true, accuracy: 100 }),
    );
  });
});
