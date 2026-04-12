import { DiscoverState } from './state';
import { Filter } from './urlState';

export interface ESQuery {
  query: any;
  sort?: any[];
  size?: number;
  from?: number;
  aggs?: any;
  _source?: any;
}

export function buildQuery(
  state: DiscoverState,
  timeField: string | null,
  searchableFields: string[] = [],
): ESQuery {
  const must: any[] = [];
  const filter: any[] = [];

  if (state.query.trim()) {
    // Elastigo's query_string requires an explicit `fields` array — `default_field: *`
    // and no-field variants both return zero hits. Passing the concrete list of text/
    // keyword fields from field_caps is the reliable path.
    must.push({
      query_string: {
        query: state.query,
        fields: searchableFields.length > 0 ? searchableFields : ['message'],
      },
    });
  }

  if (timeField) {
    filter.push({
      range: {
        [timeField]: {
          gte: state.timeRange.from,
          lte: state.timeRange.to,
          format: 'strict_date_optional_time||epoch_millis',
        },
      },
    });
  }

  for (const f of state.filters) {
    if (f.disabled) continue;
    const clause = filterToClause(f);
    if (clause) filter.push(clause);
  }

  const query =
    must.length === 0 && filter.length === 0
      ? { match_all: {} }
      : { bool: { must, filter } };

  const sort = state.sort.length > 0
    ? state.sort.map(([field, dir]) => ({ [field]: { order: dir } }))
    : timeField ? [{ [timeField]: { order: 'desc' } }] : [];

  return {
    query,
    sort,
    size: 500,
  };
}

export function buildHistogramQuery(
  state: DiscoverState,
  timeField: string,
  interval: string,
  searchableFields: string[] = [],
): ESQuery {
  const q = buildQuery(state, timeField, searchableFields);
  return {
    query: q.query,
    size: 0,
    aggs: {
      histogram: {
        date_histogram: {
          field: timeField,
          fixed_interval: interval,
          min_doc_count: 0,
        },
      },
    },
  };
}

function filterToClause(f: Filter): any | null {
  switch (f.operator) {
    case 'is':
      return { match: { [f.field]: f.value } };
    case 'is_not':
      return { bool: { must_not: [{ match: { [f.field]: f.value } }] } };
    case 'exists':
      return { exists: { field: f.field } };
    case 'not_exists':
      return { bool: { must_not: [{ exists: { field: f.field } }] } };
    case 'is_one_of':
      return { terms: { [f.field]: f.value } };
    case 'range':
      return { range: { [f.field]: f.value } };
    default:
      return null;
  }
}

export function autoInterval(from: Date, to: Date): string {
  const ms = to.getTime() - from.getTime();
  if (ms <= 60 * 1000) return '1s';
  if (ms <= 10 * 60 * 1000) return '10s';
  if (ms <= 60 * 60 * 1000) return '1m';
  if (ms <= 6 * 60 * 60 * 1000) return '5m';
  if (ms <= 24 * 60 * 60 * 1000) return '30m';
  if (ms <= 7 * 24 * 60 * 60 * 1000) return '3h';
  if (ms <= 30 * 24 * 60 * 60 * 1000) return '1d';
  return '1w';
}
