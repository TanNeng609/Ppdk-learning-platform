export const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api';

/** A response error from the API, preserving its status for callers that need to retry. */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    statusText: string,
  ) {
    super(`HTTP ${status}: ${statusText}`);
    this.name = 'HttpError';
  }
}

/**
 * Shared HTTP client for API requests with JWT Bearer header.
 * Owner: Tan Khang Jie (TKJ)
 */
export class HttpClient {
  private static getToken(): string | null {
    return localStorage.getItem('ppdk_token');
  }

  private static headers(): HeadersInit {
    const token = this.getToken();
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  private static ensureOk(res: Response): void {
    if (!res.ok) {
      throw new HttpError(res.status, res.statusText);
    }
  }

  static async get<T>(path: string): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: this.headers(),
    });
    this.ensureOk(res);
    return res.json() as Promise<T>;
  }

  static async post<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(body),
    });
    this.ensureOk(res);
    return res.json() as Promise<T>;
  }

  static async put<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'PUT',
      headers: this.headers(),
      body: JSON.stringify(body),
    });
    this.ensureOk(res);
    return res.json() as Promise<T>;
  }

  static async getBlob(path: string): Promise<Blob> {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: this.headers(),
    });
    this.ensureOk(res);
    return res.blob();
  }
}
