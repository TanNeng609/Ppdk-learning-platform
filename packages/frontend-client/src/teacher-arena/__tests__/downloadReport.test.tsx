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

describe('Download report button', () => {
  let container: HTMLDivElement;
  let root: Root;
  const button = () =>
    Array.from(container.querySelectorAll('button')).find((b) => /report/i.test(b.textContent!))!;

  beforeEach(async () => {
    vi.useFakeTimers();
    vi.spyOn(HttpClient, 'get').mockResolvedValue({
      userId: 'child-1',
      fullName: 'Adam',
      avatarIconUrl: '',
      attempts: 0,
      stars: 0,
      averageAccuracy: null,
      timeSec: 0,
      lastActiveAt: null,
      skills: [],
      recentAttempts: [],
      badges: [],
    });
    // jsdom has neither of these
    URL.createObjectURL = vi.fn(() => 'blob:report');
    URL.revokeObjectURL = vi.fn();
    container = document.body.appendChild(document.createElement('div'));
    root = createRoot(container);
    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/teacher/children/child-1/progress']}>
          <Routes>
            <Route path="/teacher/children/:id/progress" element={<ChildProgressPage />} />
          </Routes>
        </MemoryRouter>,
      );
    });
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('saves the PDF under the child name and cannot be pressed twice', async () => {
    let answer!: (blob: Blob) => void;
    const getBlob = vi
      .spyOn(HttpClient, 'getBlob')
      .mockReturnValue(new Promise((resolve) => (answer = resolve)));
    let saved = '';
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      saved = `${this.href} ${this.download}`;
    });

    await act(async () => button().click());
    expect(getBlob).toHaveBeenCalledWith('/teacher/reports/children/child-1.pdf');
    expect(button().disabled).toBe(true);

    await act(async () => answer(new Blob(['%PDF-'])));
    expect(saved).toBe('blob:report Adam progress report.pdf');
    expect(button().disabled).toBe(false);
    vi.runAllTimers();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:report');
  });

  it('explains a failed download and lets the teacher try again', async () => {
    vi.spyOn(HttpClient, 'getBlob').mockRejectedValue(new HttpError(401, 'Unauthorized'));
    await act(async () => button().click());
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('log in again');
    expect(button().disabled).toBe(false);
  });
});
