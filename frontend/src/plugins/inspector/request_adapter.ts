// frontend/src/plugins/inspector/request_adapter.ts
import type { RequestInfo, RequestHandle } from './types';
import { RequestStatus } from './types';

export class RequestAdapter {
  private requests: RequestInfo[] = [];
  private subscribers: (() => void)[] = [];

  private notify(): void {
    for (const fn of this.subscribers) {
      fn();
    }
  }

  startRequest(name: string): RequestHandle {
    const id = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `req-${Date.now()}-${Math.random().toString(36).slice(2)}`;

    const info: RequestInfo = {
      id,
      name,
      startTime: Date.now(),
      status: RequestStatus.PENDING,
    };

    this.requests = [...this.requests, info];
    this.notify();

    const update = (patch: Partial<RequestInfo>): void => {
      this.requests = this.requests.map((r) => (r.id === id ? { ...r, ...patch } : r));
      this.notify();
    };

    const self = this;

    const handle: RequestHandle = {
      json(body: Record<string, unknown>): RequestHandle {
        update({ json: body });
        return handle;
      },
      stats(stats: RequestInfo['stats']): RequestHandle {
        update({ stats });
        return handle;
      },
      ok(response: Record<string, unknown>): void {
        const currentReq = self.requests.find((r) => r.id === id);
        const startTime = currentReq?.startTime ?? info.startTime;
        update({ status: RequestStatus.OK, response, time: Date.now() - startTime });
      },
      error(message: string): void {
        const currentReq = self.requests.find((r) => r.id === id);
        const startTime = currentReq?.startTime ?? info.startTime;
        update({ status: RequestStatus.ERROR, error: message, time: Date.now() - startTime });
      },
    };

    return handle;
  }

  getRequests(): RequestInfo[] {
    return this.requests;
  }

  subscribe(fn: () => void): () => void {
    this.subscribers = [...this.subscribers, fn];
    return () => {
      this.subscribers = this.subscribers.filter((s) => s !== fn);
    };
  }

  reset(): void {
    this.requests = [];
    this.notify();
  }
}
