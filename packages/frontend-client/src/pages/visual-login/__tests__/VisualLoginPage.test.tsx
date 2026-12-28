// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AppRoutes } from '../../../App';
import { HttpClient } from '../../../api-client/HttpClient';
import { getSensoryPreference } from '../../../utils/sensoryPref';
import { saveAuthSession, TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../authSession';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

async function flushPromises() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

vi.mock('socket.io-client', () => ({
  io: () => ({ on: vi.fn(), off: vi.fn(), disconnect: vi.fn() }),
}));

describe('VisualLoginPage, CommonNavBar & Role Route Guards (UC1)', () => {
  let container: HTMLDivElement;
  let root: Root;

  const mockAvatars = [
    { userId: 'child-1', fullName: 'Adam', avatarIconUrl: 'avatars/cat.svg' },
    { userId: 'child-2', fullName: 'Siti', avatarIconUrl: 'avatars/rabbit.svg' },
  ];

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    localStorage.clear();

    Object.defineProperty(window, 'speechSynthesis', {
      writable: true,
      value: {
        cancel: vi.fn(),
        speak: vi.fn(),
      },
    });
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('allows Adam to log in by tapping avatar and 3 pictures, saves session + sensoryPref, opens /child, and hides teacher links', async () => {
    const getSpy = vi.spyOn(HttpClient, 'get').mockImplementation(async (path: string) => {
      if (path === '/auth/avatars') return { children: mockAvatars };
      if (path === '/children/me/activities') return { activities: [] };
      if (path === '/children/me/rewards') return { totalStars: 3, badges: [] };
      return {};
    });

    const postSpy = vi.spyOn(HttpClient, 'post').mockResolvedValueOnce({
      token: 'child-jwt-token',
      user: { id: 'child-1', fullName: 'Adam', role: 'CHILD' },
      sensoryPref: { soundOn: false, reducedMotion: true },
    });

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/login']}>
          <AppRoutes />
        </MemoryRouter>,
      );
    });
    await flushPromises();

    expect(getSpy).toHaveBeenCalledWith('/auth/avatars');

    // Tap Adam's avatar
    const adamButton = container.querySelector(
      'button[aria-label="Select Adam"]',
    ) as HTMLButtonElement;
    expect(adamButton).not.toBeNull();
    await act(async () => {
      adamButton.click();
    });

    // Tap 3 pictures: Star (1), Apple (2), Sun (3) -> "1-2-3"
    const starBtn = container.querySelector('button[aria-label="Star (1)"]') as HTMLButtonElement;
    const appleBtn = container.querySelector('button[aria-label="Apple (2)"]') as HTMLButtonElement;
    const sunBtn = container.querySelector('button[aria-label="Sun (3)"]') as HTMLButtonElement;
    expect(starBtn).not.toBeNull();
    expect(appleBtn).not.toBeNull();
    expect(sunBtn).not.toBeNull();

    await act(async () => {
      starBtn.click();
    });
    await act(async () => {
      appleBtn.click();
    });
    await act(async () => {
      sunBtn.click();
    });
    await flushPromises();

    expect(postSpy).toHaveBeenCalledWith('/auth/child/login', {
      avatarId: 'child-1',
      pin: '1-2-3',
    });

    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('child-jwt-token');
    expect(JSON.parse(localStorage.getItem(USER_STORAGE_KEY) ?? 'null')).toEqual({
      id: 'child-1',
      fullName: 'Adam',
      role: 'CHILD',
    });
    expect(getSensoryPreference()).toEqual({ soundOn: false, reducedMotion: true });

    // Navigated to /child and teacher links are hidden from children
    expect(container.querySelector('h1')?.textContent).toBe('Hi, Adam!');
    expect(container.querySelector('header img')?.getAttribute('src')).toBe(
      '/assets/avatars/cat.svg',
    );
    expect(container.textContent).not.toContain('Teacher');
  });

  it('shows friendly feedback on wrong child PIN (401) and lockout (423)', async () => {
    vi.spyOn(HttpClient, 'get').mockResolvedValue({ children: mockAvatars });
    vi.spyOn(HttpClient, 'post')
      .mockRejectedValueOnce(new Error('HTTP 401: Unauthorized'))
      .mockRejectedValueOnce(new Error('HTTP 423: Locked'));

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/login']}>
          <AppRoutes />
        </MemoryRouter>,
      );
    });
    await flushPromises();

    const adamButton = container.querySelector(
      'button[aria-label="Select Adam"]',
    ) as HTMLButtonElement;
    await act(async () => {
      adamButton.click();
    });

    const tapWrongThree = async () => {
      const heartBtn = container.querySelector(
        'button[aria-label="Heart (4)"]',
      ) as HTMLButtonElement;
      for (let i = 0; i < 3; i += 1) {
        await act(async () => {
          heartBtn.click();
        });
      }
      await flushPromises();
    };

    await tapWrongThree();
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('did not match');

    await tapWrongThree();
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('5 minutes');
  });

  it('allows teacher email/password login, saves session, opens /teacher, and clears session on logout', async () => {
    vi.spyOn(HttpClient, 'get').mockImplementation(async (path: string) => ({
      children: path === '/teacher/children' ? [] : mockAvatars,
    }));
    const postSpy = vi.spyOn(HttpClient, 'post').mockResolvedValueOnce({
      token: 'teacher-jwt-token',
      user: { id: 'teacher-1', fullName: 'Cikgu Aisyah', role: 'TEACHER' },
    });

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/login']}>
          <AppRoutes />
        </MemoryRouter>,
      );
    });
    await flushPromises();

    // Switch to Teacher Login tab
    const teacherTab = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Teacher Login',
    ) as HTMLButtonElement;
    await act(async () => {
      teacherTab.click();
    });

    const emailInput = container.querySelector('#teacher-email') as HTMLInputElement;
    const passwordInput = container.querySelector('#teacher-password') as HTMLInputElement;
    const form = container.querySelector('form') as HTMLFormElement;

    // The eye button shows and hides the password
    const eye = container.querySelector('button[aria-label="Show password"]') as HTMLButtonElement;
    await act(async () => {
      eye.click();
    });
    expect(passwordInput.type).toBe('text');
    await act(async () => {
      eye.click();
    });
    expect(passwordInput.type).toBe('password');

    const setNativeValue = (el: HTMLInputElement, value: string) => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
      setter?.call(el, value);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    };

    await act(async () => {
      setNativeValue(emailInput, 'aisyah@ppdk.edu.my');
      setNativeValue(passwordInput, 'Teacher123!');
    });

    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    await flushPromises();

    expect(postSpy).toHaveBeenCalledWith('/auth/teacher/login', {
      email: 'aisyah@ppdk.edu.my',
      password: 'Teacher123!',
    });
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('teacher-jwt-token');
    expect(container.querySelector('main')?.textContent).toContain('My class');

    // Click Log Out in CommonNavBar
    const logoutBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Log Out',
    ) as HTMLButtonElement;
    expect(logoutBtn).not.toBeNull();
    await act(async () => {
      logoutBtn.click();
    });
    await flushPromises();

    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem(USER_STORAGE_KEY)).toBeNull();
    expect(container.textContent).toContain('learning today?');
  });

  it('redirects a child trying to open /teacher back to /login and blocks unauthenticated /child', async () => {
    vi.spyOn(HttpClient, 'get').mockResolvedValue({ children: mockAvatars });

    // Unauthenticated user on /child -> redirected to /login
    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/child']}>
          <AppRoutes />
        </MemoryRouter>,
      );
    });
    await flushPromises();
    expect(container.textContent).toContain('learning today?');

    // Logged-in child trying to open /teacher -> redirected to /login
    await act(async () => {
      saveAuthSession('child-jwt', { id: 'child-1', fullName: 'Adam', role: 'CHILD' });
      root.render(
        <MemoryRouter initialEntries={['/teacher']}>
          <AppRoutes />
        </MemoryRouter>,
      );
    });
    await flushPromises();
    expect(container.textContent).toContain('learning today?');
    expect(container.querySelector('main')?.textContent).not.toContain('My class');
  });
});
