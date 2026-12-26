const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api';

/**
 * Shared HTTP client for API requests with JWT Bearer header.
 * Owner: Tan Khang Jie (TKJ)
 */
export class HttpClient {
  private static getToken(): string | null {
    return localStorage.getItem('ppdk_token');
  }

  static async get<T>(path: string): Promise<T> {
    const token = this.getToken();
    const res = await fetch(`${API_BASE}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${res.statusText}`);
    }
    return res.json() as Promise<T>;
  }

  static async post<T>(path: string, body: unknown): Promise<T> {
    const token = this.getToken();
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${res.statusText}`);
    }
    return res.json() as Promise<T>;
  }
}
