import { describe, it, expect } from 'vitest';
import { tabifyAggResponse } from './tabify';
import type { AggConfig } from '../types';

describe('tabifyAggResponse', () => {
  it('terms + count produces 3 rows and 2 columns', () => {
    const aggs: AggConfig[] = [
      {
        id: 'bucket1',
        type: 'terms',
        enabled: true,
        schema: 'bucket',
        params: { field: 'category' },
        label: 'Category',
      },
      {
        id: 'metric1',
        type: 'count',
        enabled: true,
        schema: 'metric',
        params: {},
        label: 'Count',
      },
    ];

    const aggResponse = {
      bucket1: {
        buckets: [
          { key: 'electronics', doc_count: 120 },
          { key: 'clothing', doc_count: 85 },
          { key: 'books', doc_count: 60 },
        ],
      },
    };

    const result = tabifyAggResponse(aggs, aggResponse);

    expect(result.type).toBe('datatable');
    expect(result.columns).toHaveLength(2);
    expect(result.columns[0].id).toBe('bucket1');
    expect(result.columns[1].id).toBe('metric1');
    expect(result.rows).toHaveLength(3);
    expect(result.rows[0]['bucket1']).toBe('electronics');
    expect(result.rows[0]['metric1']).toBe(120);
    expect(result.rows[1]['bucket1']).toBe('clothing');
    expect(result.rows[1]['metric1']).toBe(85);
    expect(result.rows[2]['bucket1']).toBe('books');
    expect(result.rows[2]['metric1']).toBe(60);
  });

  it('date_histogram + avg produces 2 rows with correct values', () => {
    const aggs: AggConfig[] = [
      {
        id: 'date1',
        type: 'date_histogram',
        enabled: true,
        schema: 'bucket',
        params: { field: '@timestamp', interval: '1d' },
        label: 'Date',
      },
      {
        id: 'avg1',
        type: 'avg',
        enabled: true,
        schema: 'metric',
        params: { field: 'bytes' },
        label: 'Avg Bytes',
      },
    ];

    const aggResponse = {
      date1: {
        buckets: [
          { key_as_string: '2024-01-01', key: 1704067200000, doc_count: 50, avg1: { value: 1500.5 } },
          { key_as_string: '2024-01-02', key: 1704153600000, doc_count: 75, avg1: { value: 2200.0 } },
        ],
      },
    };

    const result = tabifyAggResponse(aggs, aggResponse);

    expect(result.type).toBe('datatable');
    expect(result.columns).toHaveLength(2);
    expect(result.rows).toHaveLength(2);
    expect(result.rows[0]['date1']).toBe('2024-01-01');
    expect(result.rows[0]['avg1']).toBe(1500.5);
    expect(result.rows[1]['date1']).toBe('2024-01-02');
    expect(result.rows[1]['avg1']).toBe(2200.0);
  });

  it('metric-only produces a single row', () => {
    const aggs: AggConfig[] = [
      {
        id: 'avg1',
        type: 'avg',
        enabled: true,
        schema: 'metric',
        params: { field: 'price' },
        label: 'Avg Price',
      },
      {
        id: 'max1',
        type: 'max',
        enabled: true,
        schema: 'metric',
        params: { field: 'price' },
        label: 'Max Price',
      },
    ];

    const aggResponse = {
      avg1: { value: 42.5 },
      max1: { value: 199.99 },
    };

    const result = tabifyAggResponse(aggs, aggResponse);

    expect(result.type).toBe('datatable');
    expect(result.columns).toHaveLength(2);
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]['avg1']).toBe(42.5);
    expect(result.rows[0]['max1']).toBe(199.99);
  });
});
