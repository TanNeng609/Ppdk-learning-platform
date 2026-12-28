// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpClient } from '../../api-client/HttpClient';
import { ClassProgressPage } from '../ClassProgressPage';

vi.mock('socket.io-client', () => ({
  io: () => ({ on: vi.fn(), off: vi.fn(), disconnect: vi.fn() }),
}));

describe('ClassProgressPage', () => {
  let container: HTMLDivElement;
  let root: Root;

  const open = () =>
    act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/teacher/progress']}>
          <Routes>
            <Route path="/teacher/progress" element={<ClassProgressPage />} />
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

  it('recovers after an error and links every child to their own page', async () => {
    const get = vi.spyOn(HttpClient, 'get').mockRejectedValueOnce(new Error('offline'));
    await open();
    expect(container.querySelector('[role="alert"]')).not.toBeNull();

    const child = { avatarIconUrl: '', timeSec: 0, lastActiveAt: null };
    get.mockResolvedValue({
      children: [
        { ...child, userId: 'a', fullName: 'Adam', attempts: 2, stars: 5, averageAccuracy: 75 },
        { ...child, userId: 'b', fullName: 'Siti', attempts: 0, stars: 0, averageAccuracy: null },
      ],
    });
    await act(async () => container.querySelector('button')!.click());

    expect(container.querySelector('[role="alert"]')).toBeNull();
    const rows = Array.from(container.querySelectorAll('tbody tr'));
    expect(rows[0].textContent).toContain('75%');
    expect(rows[1].textContent).toContain('No results');
    expect(rows[1].querySelector('a')?.getAttribute('href')).toBe('/teacher/children/b/progress');
  });
});
