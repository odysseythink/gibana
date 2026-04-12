import type { BucketAggType, MetricAggType } from '../types';

export interface AggTypeDef {
  name: string;
  type: 'bucket' | 'metric';
  dslName: string;
  params: string[];
}

export const BUCKET_TYPES: Record<BucketAggType, AggTypeDef> = {
  date_histogram: { name: 'Date Histogram', type: 'bucket', dslName: 'date_histogram', params: ['field', 'interval'] },
  terms: { name: 'Terms', type: 'bucket', dslName: 'terms', params: ['field', 'size'] },
  histogram: { name: 'Histogram', type: 'bucket', dslName: 'histogram', params: ['field', 'interval'] },
  range: { name: 'Range', type: 'bucket', dslName: 'range', params: ['field', 'ranges'] },
  date_range: { name: 'Date Range', type: 'bucket', dslName: 'date_range', params: ['field', 'ranges'] },
  filters: { name: 'Filters', type: 'bucket', dslName: 'filters', params: ['filters'] },
  significant_terms: { name: 'Significant Terms', type: 'bucket', dslName: 'significant_terms', params: ['field'] },
  geohash_grid: { name: 'Geohash Grid', type: 'bucket', dslName: 'geohash_grid', params: ['field', 'precision'] },
  geotile_grid: { name: 'Geotile Grid', type: 'bucket', dslName: 'geotile_grid', params: ['field', 'precision'] },
};

export const METRIC_TYPES: Record<MetricAggType, AggTypeDef> = {
  count: { name: 'Count', type: 'metric', dslName: 'value_count', params: [] },
  sum: { name: 'Sum', type: 'metric', dslName: 'sum', params: ['field'] },
  avg: { name: 'Average', type: 'metric', dslName: 'avg', params: ['field'] },
  min: { name: 'Min', type: 'metric', dslName: 'min', params: ['field'] },
  max: { name: 'Max', type: 'metric', dslName: 'max', params: ['field'] },
  cardinality: { name: 'Unique Count', type: 'metric', dslName: 'cardinality', params: ['field'] },
  median: { name: 'Median', type: 'metric', dslName: 'percentiles', params: ['field'] },
  percentiles: { name: 'Percentiles', type: 'metric', dslName: 'percentiles', params: ['field', 'percents'] },
  top_hits: { name: 'Top Hit', type: 'metric', dslName: 'top_hits', params: ['field', 'size', 'sort', 'sortOrder'] },
  value_count: { name: 'Value Count', type: 'metric', dslName: 'value_count', params: ['field'] },
  stats: { name: 'Stats', type: 'metric', dslName: 'stats', params: ['field'] },
  extended_stats: { name: 'Extended Stats', type: 'metric', dslName: 'extended_stats', params: ['field'] },
};

export function isCountAgg(type: string): boolean {
  return type === 'count';
}
