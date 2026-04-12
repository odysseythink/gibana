import { describe, it, expect } from 'vitest';
import { AggConfigs } from './agg_configs';
import type { AggConfig } from '../types';

describe('AggConfigs', () => {
  it('date_histogram + count produces correct DSL structure', () => {
    const aggs: AggConfig[] = [
      {
        id: '1',
        type: 'date_histogram',
        enabled: true,
        schema: 'bucket',
        params: { field: '@timestamp', interval: 'auto' },
      },
      {
        id: '2',
        type: 'count',
        enabled: true,
        schema: 'metric',
        params: {},
      },
    ];

    const configs = new AggConfigs(aggs);
    const dsl = configs.toDsl();

    expect(dsl).toHaveProperty('1');
    const bucket = dsl['1'] as Record<string, unknown>;
    expect(bucket).toHaveProperty('date_histogram');
    expect((bucket['date_histogram'] as Record<string, unknown>)['field']).toBe('@timestamp');
    expect(bucket).toHaveProperty('aggs');
    const innerAggs = bucket['aggs'] as Record<string, unknown>;
    expect(innerAggs).toHaveProperty('2');
    expect(innerAggs['2']).toEqual({ value_count: { field: '_index' } });
  });

  it('terms + avg nests metrics inside bucket aggs', () => {
    const aggs: AggConfig[] = [
      {
        id: 'bucket1',
        type: 'terms',
        enabled: true,
        schema: 'bucket',
        params: { field: 'category', size: 10 },
      },
      {
        id: 'metric1',
        type: 'avg',
        enabled: true,
        schema: 'metric',
        params: { field: 'price' },
      },
    ];

    const configs = new AggConfigs(aggs);
    const dsl = configs.toDsl();

    expect(dsl).toHaveProperty('bucket1');
    const bucket = dsl['bucket1'] as Record<string, unknown>;
    expect(bucket).toHaveProperty('terms');
    expect((bucket['terms'] as Record<string, unknown>)['field']).toBe('category');
    expect(bucket).toHaveProperty('aggs');
    const innerAggs = bucket['aggs'] as Record<string, unknown>;
    expect(innerAggs).toHaveProperty('metric1');
    expect(innerAggs['metric1']).toEqual({ avg: { field: 'price' } });
  });

  it('disabled aggs are skipped', () => {
    const aggs: AggConfig[] = [
      {
        id: '1',
        type: 'terms',
        enabled: false,
        schema: 'bucket',
        params: { field: 'status' },
      },
      {
        id: '2',
        type: 'count',
        enabled: true,
        schema: 'metric',
        params: {},
      },
    ];

    const configs = new AggConfigs(aggs);
    const dsl = configs.toDsl();

    // No buckets (the terms agg is disabled), so metrics are top-level
    expect(dsl).not.toHaveProperty('1');
    expect(dsl).toHaveProperty('2');
  });

  it('metric-only (no buckets) returns metrics as top-level aggs', () => {
    const aggs: AggConfig[] = [
      {
        id: 'avg1',
        type: 'avg',
        enabled: true,
        schema: 'metric',
        params: { field: 'bytes' },
      },
      {
        id: 'max1',
        type: 'max',
        enabled: true,
        schema: 'metric',
        params: { field: 'bytes' },
      },
    ];

    const configs = new AggConfigs(aggs);
    const dsl = configs.toDsl();

    expect(dsl).toHaveProperty('avg1');
    expect(dsl['avg1']).toEqual({ avg: { field: 'bytes' } });
    expect(dsl).toHaveProperty('max1');
    expect(dsl['max1']).toEqual({ max: { field: 'bytes' } });
  });
});
