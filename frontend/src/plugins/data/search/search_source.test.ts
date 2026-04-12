import { describe, it, expect } from 'vitest';
import { SearchSource } from './search_source';
import type { Filter } from '../types';

describe('SearchSource', () => {
  it('builds search request with fluent API (index, query, size)', () => {
    const source = new SearchSource();
    source
      .setField('index', 'my-index')
      .setField('query', { language: 'lucene', query: 'hello world' })
      .setField('size', 25);

    const { index, body } = source.getSearchRequest();

    expect(index).toBe('my-index');
    expect(body.size).toBe(25);
    expect(body.query).toBeDefined();
    expect(body.query.bool.must).toHaveLength(1);
    expect(body.query.bool.must[0]).toMatchObject({
      query_string: { query: 'hello world' },
    });
  });

  it('includes filters in the query', () => {
    const filter: Filter = {
      meta: {
        type: 'phrase',
        key: 'status',
        params: 'active',
        disabled: false,
        negate: false,
      },
    };

    const source = new SearchSource();
    source
      .setField('index', 'logs-*')
      .setField('filter', [filter]);

    const { body } = source.getSearchRequest();

    expect(body.query.bool.filter).toHaveLength(1);
    expect(body.query.bool.filter[0]).toMatchObject({
      match_phrase: { status: 'active' },
    });
  });

  it('includes sort in the search request', () => {
    const source = new SearchSource();
    source
      .setField('index', 'events')
      .setField('sort', [{ '@timestamp': { order: 'desc' } }]);

    const { body } = source.getSearchRequest();

    expect(body.sort).toEqual([{ '@timestamp': { order: 'desc' } }]);
  });

  it('creates child inheriting parent filters', () => {
    const parentFilter: Filter = {
      meta: {
        type: 'phrase',
        key: 'env',
        params: 'prod',
        disabled: false,
        negate: false,
      },
    };
    const childFilter: Filter = {
      meta: {
        type: 'phrase',
        key: 'level',
        params: 'error',
        disabled: false,
        negate: false,
      },
    };

    const parent = new SearchSource();
    parent.setField('index', 'logs-*').setField('filter', [parentFilter]);

    const child = new SearchSource();
    child.setParent(parent).setField('filter', [childFilter]);

    const { index, body } = child.getSearchRequest();

    expect(index).toBe('logs-*');
    expect(body.query.bool.filter).toHaveLength(2);
    expect(body.query.bool.filter[0]).toMatchObject({ match_phrase: { env: 'prod' } });
    expect(body.query.bool.filter[1]).toMatchObject({ match_phrase: { level: 'error' } });
  });
});
