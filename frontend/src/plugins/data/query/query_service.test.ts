import { describe, it, expect } from 'vitest';
import { QueryService } from './query_service';

describe('QueryService', () => {
  it('composes all sub-services (all defined)', () => {
    const qs = new QueryService();
    expect(qs.filterManager).toBeDefined();
    expect(qs.timefilter).toBeDefined();
    expect(qs.queryString).toBeDefined();
  });

  it('returns complete state (set query + time, verify getState)', () => {
    const qs = new QueryService();
    qs.queryString.setQuery({ language: 'lucene', query: 'status:200' });
    qs.timefilter.setTime({ from: 'now-1h', to: 'now' });
    const state = qs.getState();
    expect(state.query).toEqual({ language: 'lucene', query: 'status:200' });
    expect(state.time).toEqual({ from: 'now-1h', to: 'now' });
    expect(state.filters).toEqual([]);
    expect(state.refreshInterval).toEqual({ pause: true, value: 0 });
  });

  it('clears all state (set things, clearAll, verify defaults)', () => {
    const qs = new QueryService();
    qs.queryString.setQuery({ language: 'lucene', query: 'error:true' });
    qs.timefilter.setTime({ from: 'now-7d', to: 'now' });
    qs.timefilter.setRefreshInterval({ pause: false, value: 5000 });
    qs.filterManager.addFilters({ meta: { key: 'status', type: 'phrase' }, query: { match: {} } });

    qs.clearAll();

    const state = qs.getState();
    expect(state.query).toEqual({ language: 'kuery', query: '' });
    expect(state.filters).toEqual([]);
    expect(state.time).toEqual({ from: 'now-15m', to: 'now' });
    expect(state.refreshInterval).toEqual({ pause: true, value: 0 });
  });
});
