class HttpClient {
  private basePath: string;
  private currentSpace: string = 'default';

  constructor(basePath = '') {
    this.basePath = basePath;
  }

  setCurrentSpace(space: string): void {
    this.currentSpace = space;
  }

  async fetch<T>(path: string, options: Omit<RequestInit, 'body'> & { body?: any } = {}): Promise<T> {
    const url = `${this.basePath}${path}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'kbn-xsrf': 'true',
      'kbn-space': this.currentSpace,
      ...(options.headers as Record<string, string> || {}),
    };

    const config: RequestInit = {
      ...options,
      headers,
      credentials: 'same-origin',
    };

    if (options.body && typeof options.body === 'object' && !(options.body instanceof FormData)) {
      config.body = JSON.stringify(options.body);
    }

    const response = await window.fetch(url, config);

    if (response.status === 401) {
      const currentPath = window.location.pathname + window.location.search;
      window.location.href = `/login?next=${encodeURIComponent(currentPath)}`;
      throw new Error('Session expired');
    }

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({ message: response.statusText }));
      throw new Error(errorBody.message || `HTTP ${response.status}`);
    }

    return response.json();
  }
}

export const http = new HttpClient();
export type { HttpClient };
