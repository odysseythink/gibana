// Query types
export interface Query {
  language: 'kuery' | 'lucene';
  query: string;
}

export interface AggregateQuery {
  esql?: string;
}

export type AnyQuery = Query | AggregateQuery;

export function isAggregateQuery(q: AnyQuery): q is AggregateQuery {
  return 'esql' in q;
}

// Time types
export interface TimeRange {
  from: string;
  to: string;
}

export interface RefreshInterval {
  pause: boolean;
  value: number;
}

// Filter types
export type FilterOperator =
  | 'is'
  | 'is_not'
  | 'exists'
  | 'not_exists'
  | 'is_one_of'
  | 'is_not_one_of'
  | 'is_between'
  | 'range';

export interface FilterMeta {
  key?: string;
  type?: string;
  alias?: string | null;
  disabled?: boolean;
  negate?: boolean;
  index?: string;
  controlledBy?: string;
  params?: unknown;
  value?: string;
}

export interface Filter {
  meta: FilterMeta;
  query?: Record<string, unknown>;
  $state?: {
    store: FilterStateStore;
  };
}

export enum FilterStateStore {
  APP_STATE = 'appState',
  GLOBAL_STATE = 'globalState',
}

// Field types
export interface FieldInfo {
  name: string;
  type: string;
  searchable: boolean;
  aggregatable: boolean;
  esType?: string;
}

// Aggregation types
export type BucketAggType =
  | 'date_histogram'
  | 'terms'
  | 'histogram'
  | 'range'
  | 'date_range'
  | 'filters'
  | 'significant_terms'
  | 'geohash_grid'
  | 'geotile_grid';

export type MetricAggType =
  | 'count'
  | 'sum'
  | 'avg'
  | 'min'
  | 'max'
  | 'cardinality'
  | 'median'
  | 'percentiles'
  | 'top_hits'
  | 'value_count'
  | 'stats'
  | 'extended_stats';

export interface AggConfig {
  id: string;
  type: BucketAggType | MetricAggType;
  enabled: boolean;
  schema: 'bucket' | 'metric';
  params: Record<string, unknown>;
  label?: string;
}

// Search types
export interface SearchRequest {
  index: string;
  body: Record<string, unknown>;
}

export interface SearchResponse {
  hits: {
    total: {
      value: number;
      relation: string;
    };
    hits: Array<{
      _index: string;
      _id: string;
      _source: Record<string, unknown>;
      _score?: number;
      sort?: unknown[];
      fields?: Record<string, unknown[]>;
    }>;
  };
  aggregations?: Record<string, unknown>;
  took: number;
  timed_out: boolean;
}

// Query state
export interface QueryState {
  query: Query;
  filters: Filter[];
  time: TimeRange;
  refreshInterval: RefreshInterval;
}

// Search source
export interface SearchSourceFields {
  index?: string;
  query?: Query;
  filter?: Filter[];
  sort?: Array<Record<string, { order: 'asc' | 'desc' }>>;
  aggs?: AggConfig[];
  from?: number;
  size?: number;
  fields?: string[];
  _source?: boolean | string[];
  highlight?: Record<string, unknown>;
}

// Re-export from expressions
export type { Datatable, DatatableColumn, DatatableRow } from '../expressions/types';
