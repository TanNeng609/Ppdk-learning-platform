// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpClient, HttpError } from '../../api-client/HttpClient';
import { PlanEditorPage } from '../PlanEditorPage';

const child = {
  userId: 'child-1',
  fullName: 'Adam',
  avatarIconUrl: 'avatars/cat.svg',
  assignments: [{ activityId: 'act-1', difficultyLevel: 1 }],
  sensoryPref: { soundOn: true, reducedMotion: false },
};
const activity = (id: string, type: string, title: string, difficultyLevel: number) => ({
  id,
  type,
  title,
  difficultyLevel,
  audioPromptUrl: '',
  visualAssetUrl: '',
  content: {},
});

describe('PlanEditorPage', () => {
  let container: HTMLDivElement;
  let root: Root;

  const open = (id: string) =>
    act(async () => {
      root.render(
        <MemoryRouter initialEntries={[`/teacher/children/${id}/plan`]}>
          <Routes>
            <Route path="/teacher/children/:id/plan" element={<PlanEditorPage />} />
          </Routes>
        </MemoryRouter>,
      );
    });
  const tick = (label: string) =>
    act(async () => {
      Array.from(container.querySelectorAll('label'))
        .find((l) => l.textContent?.includes(label))!
        .querySelector('input')!
        .click();
    });
  const saveButton = () =>
    Array.from(container.querySelectorAll('button')).find((b) => b.textContent === 'Save plan')!;
  const save = () => act(async () => saveButton().click());

  beforeEach(() => {
    container = document.body.appendChild(document.createElement('div'));
    root = createRoot(container);
    vi.spyOn(HttpClient, 'get').mockImplementation(async (path: string) =>
      path === '/teacher/children'
        ? { children: [child] }
        : {
            activities: [
              activity('act-1', 'LITERACY', 'Match the Cat', 1),
              activity('act-2', 'NUMERACY', 'Count the Apples', 2),
            ],
          },
    );
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.restoreAllMocks();
  });

  it('saves the chosen activities, levels and settings', async () => {
    const put = vi.spyOn(HttpClient, 'put').mockImplementation(async (_path, body) => body);
    await open('child-1');
    expect(saveButton().disabled).toBe(true);

    await tick('Match the Cat');
    await tick('Count the Apples');
    await act(async () => {
      const level = container.querySelector<HTMLSelectElement>(
        '[aria-label="Level for Count the Apples"]',
      )!;
      level.value = '3';
      level.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await tick('Calm Mode');
    await save();

    expect(put).toHaveBeenCalledWith('/teacher/children/child-1/plan', {
      assignments: [{ activityId: 'act-2', difficultyLevel: 3 }],
      sensoryPref: { soundOn: true, reducedMotion: true },
    });
    expect(container.textContent).toContain('Plan saved');
  });

  it('keeps the changes when saving fails, so the teacher can try again', async () => {
    vi.spyOn(HttpClient, 'put').mockRejectedValue(new HttpError(500, 'Error'));
    await open('child-1');
    await tick('Count the Apples');
    await save();

    expect(container.querySelector('[role="alert"]')?.textContent).toContain('Could not save');
    expect(container.textContent).toContain('2 of 2 activities chosen');
    expect(saveButton().disabled).toBe(false);
  });

  it('explains when the child is not in the class', async () => {
    await open('someone-else');
    expect(container.textContent).toContain('This child is not in your class.');
  });
});
