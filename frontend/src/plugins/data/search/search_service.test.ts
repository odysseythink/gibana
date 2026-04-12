import { describe, it, expect, vi } from 'vitest';
import { SearchService } from './search_service';
import type { HttpClient } from '../../../services/http';

function makeHttpMock(returnValue: unknown = {}): HttpClient {
  return {
    fetch: vi.fn().mockResolvedValue(returnValue),
    setCurrentSpace: vi.fn(),
  } as unknown as HttpClient;
}

describe('SearchService', () => {
  it('executes search via http', async () => {
    const mockResponse = {
      hits: { total: { value: 1, relation: 'eq' }, hits: [] },
      took: 2,
      timed_out: false,
    };
    const http = makeHttpMock(mockResponse);
    const service = new SearchService(http);

    const result = await service.search('my-index', { query: { match_all: {} } });

    expect(http.fetch).toHaveBeenCalledWith('/internal/search/es', {
      method: 'POST',
      body: { index: 'my-index', body: { query: { match_all: {} } } },
    });
    expect(result).toBe(mockResponse);
  });

  it('fetches field capabilities', async () => {
    const mockCaps = {
      fields: {
        '@timestamp': { date: { type: 'date', searchable: true, aggregatable: true } },
      },
    };
    const http = makeHttpMock(mockCaps);
    const service = new SearchService(http);

    const result = await service.fieldCaps('logs-*');

    expect(http.fetch).toHaveBeenCalledWith('/internal/search/es/field_caps', {
      method: 'POST',
      body: { index: 'logs-*' },
    });
    expect(result).toBe(mockCaps);
  });

  it('creates a SearchSource with setField method', () => {
    const http = makeHttpMock();
    const service = new SearchService(http);

    const source = service.createSearchSource();

    expect(typeof source.setField).toBe('function');
    source.setField('index', 'test-index');
    expect(source.getField('index')).toBe('test-index');
  });
});
