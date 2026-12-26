// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { IconCard } from '../IconCard';
import { AudioButton } from '../AudioButton';
import { PageShell } from '../PageShell';
import * as audioUtils from '../../utils/audio';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('Child UI Kit (IconCard, AudioButton, PageShell)', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    localStorage.clear();
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('IconCard renders >= 64px touch target, resolved media image, status feedback, and handles click', async () => {
    const onClick = vi.fn();

    await act(async () => {
      root.render(
        <IconCard
          label="Happy"
          subtitle="Smiling face"
          badgeText="✓ Match!"
          imageUrl="flashcards-svg/emotion-happy.svg"
          selected={true}
          status="correct"
          onClick={onClick}
        />,
      );
    });

    const button = container.querySelector('button') as HTMLButtonElement;
    expect(button).not.toBeNull();
    expect(parseInt(button.style.minWidth, 10)).toBeGreaterThanOrEqual(64);
    expect(parseInt(button.style.minHeight, 10)).toBeGreaterThanOrEqual(64);
    expect(button.getAttribute('aria-pressed')).toBe('true');

    const img = container.querySelector('img') as HTMLImageElement;
    expect(img).not.toBeNull();
    expect(img.getAttribute('src')).toBe('/assets/flashcards-svg/emotion-happy.svg');
    expect(button.textContent).toContain('Happy');
    expect(button.textContent).toContain('✓ Match!');

    await act(async () => {
      button.click();
    });
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('AudioButton enforces >= 64px touch target and calls speakPrompt with text and soundOn', async () => {
    const speakSpy = vi.spyOn(audioUtils, 'speakPrompt').mockImplementation(() => {});
    const onSpeak = vi.fn();

    await act(async () => {
      root.render(
        <AudioButton text="Tap the happy face!" label="Listen" soundOn={true} onSpeak={onSpeak} />,
      );
    });

    const button = container.querySelector('button') as HTMLButtonElement;
    expect(button).not.toBeNull();
    expect(parseInt(button.style.minWidth, 10)).toBeGreaterThanOrEqual(64);
    expect(parseInt(button.style.minHeight, 10)).toBeGreaterThanOrEqual(64);
    expect(button.getAttribute('aria-label')).toBe('Play spoken instruction: Tap the happy face!');

    await act(async () => {
      button.click();
    });

    expect(speakSpy).toHaveBeenCalledWith('Tap the happy face!', true);
    expect(onSpeak).toHaveBeenCalledTimes(1);
  });

  it('PageShell renders main landmark, heading, optional >= 64px back button, headerAction, and children', async () => {
    const onBack = vi.fn();

    await act(async () => {
      root.render(
        <PageShell
          title="My Learning Board"
          subtitle="Pick an activity to start"
          onBack={onBack}
          headerAction={<AudioButton text="Welcome!" soundOn={true} />}
        >
          <p>Activity list goes here</p>
        </PageShell>,
      );
    });

    expect(container.querySelector('main')).not.toBeNull();
    expect(container.querySelector('h1')?.textContent).toBe('My Learning Board');
    expect(container.textContent).toContain('Pick an activity to start');
    expect(container.textContent).toContain('Activity list goes here');

    const backButton = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Back'),
    ) as HTMLButtonElement;
    expect(backButton).not.toBeNull();
    expect(parseInt(backButton.style.minWidth, 10)).toBeGreaterThanOrEqual(64);
    expect(parseInt(backButton.style.minHeight, 10)).toBeGreaterThanOrEqual(64);

    await act(async () => {
      backButton.click();
    });
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
