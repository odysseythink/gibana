// frontend/src/plugins/inspector/request_adapter.test.ts
import { describe, it, expect, vi } from 'vitest';
import { RequestAdapter } from './request_adapter';
import { RequestStatus } from './types';

describe('RequestAdapter', () => {
  it('startRequest creates a pending request', () => {
    const adapter = new RequestAdapter();
    adapter.startRequest('my-request');

    const requests = adapter.getRequests();
    expect(requests).toHaveLength(1);
    expect(requests[0].name).toBe('my-request');
    expect(requests[0].status).toBe(RequestStatus.PENDING);
    expect(requests[0].id).toBeTruthy();
    expect(typeof requests[0].startTime).toBe('number');
  });

  it('ok() completes with response and duration', async () => {
    const adapter = new RequestAdapter();
    const handle = adapter.startRequest('search');

    // Small delay to ensure non-zero duration
    await new Promise((resolve) => setTimeout(resolve, 5));

    const response = { hits: { total: 10 } };
    handle.ok(response);

    const requests = adapter.getRequests();
    expect(requests[0].status).toBe(RequestStatus.OK);
    expect(requests[0].response).toEqual(response);
    expect(requests[0].time).toBeGreaterThanOrEqual(0);
  });

  it('error() marks as error', () => {
    const adapter = new RequestAdapter();
    const handle = adapter.startRequest('failing-request');

    handle.error('Connection refused');

    const requests = adapter.getRequests();
    expect(requests[0].status).toBe(RequestStatus.ERROR);
    expect(requests[0].error).toBe('Connection refused');
    expect(typeof requests[0].time).toBe('number');
  });

  it('json() and stats() update the request', () => {
    const adapter = new RequestAdapter();
    const handle = adapter.startRequest('query');

    const body = { query: { match_all: {} } };
    const stats = {
      hits: { label: 'Hits', value: 42 },
      time: { label: 'Time', value: '120ms' },
    };

    handle.json(body).stats(stats);

    const requests = adapter.getRequests();
    expect(requests[0].json).toEqual(body);
    expect(requests[0].stats).toEqual(stats);
  });

  it('subscribe notifies on changes', () => {
    const adapter = new RequestAdapter();
    const fn = vi.fn();
    const unsubscribe = adapter.subscribe(fn);

    adapter.startRequest('test');
    expect(fn).toHaveBeenCalledTimes(1);

    unsubscribe();
    adapter.startRequest('test2');
    expect(fn).toHaveBeenCalledTimes(1); // no more calls after unsubscribe
  });

  it('reset() clears all requests', () => {
    const adapter = new RequestAdapter();
    adapter.startRequest('r1');
    adapter.startRequest('r2');
    expect(adapter.getRequests()).toHaveLength(2);

    adapter.reset();
    expect(adapter.getRequests()).toHaveLength(0);
  });
});
