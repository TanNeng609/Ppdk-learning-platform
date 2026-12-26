// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpClient, HttpError } from '../HttpClient';

describe('HttpClient', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('sends authenticated JSON PUT requests', async () => {
    localStorage.setItem('ppdk_token', 'teacher-token');
    fetchMock.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({ saved: true }),
    });

    await expect(HttpClient.put('/teacher/children/child-1/plan', { assignments: [] })).resolves.toEqual({
      saved: true,
    });

    expect(fetchMock).toHaveBeenCalledWith('http://localhost:4000/api/teacher/children/child-1/plan', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer teacher-token',
      },
      body: JSON.stringify({ assignments: [] }),
    });
  });

  it('downloads blobs with the authorization header', async () => {
    localStorage.setItem('ppdk_token', 'teacher-token');
    const report = new Blob(['report'], { type: 'application/pdf' });
    fetchMock.mockResolvedValue({ ok: true, blob: vi.fn().mockResolvedValue(report) });

    await expect(HttpClient.getBlob('/teacher/reports/child-1.pdf')).resolves.toBe(report);

    expect(fetchMock).toHaveBeenCalledWith('http://localhost:4000/api/teacher/reports/child-1.pdf', {
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer teacher-token',
      },
    });
  });

  it('exposes an HTTP status on refused responses', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 403, statusText: 'Forbidden' });

    await expect(HttpClient.get('/protected')).rejects.toBeInstanceOf(HttpError);
    await expect(HttpClient.get('/protected')).rejects.toMatchObject({
      name: 'HttpError',
      status: 403,
      message: 'HTTP 403: Forbidden',
    });
  });
});
