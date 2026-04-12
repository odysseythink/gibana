import { Filter, Query, TimeRange } from '../types';

/**
 * Converts a single Filter to an ES query clause.
 * Returns null if the filter is disabled.
 * Wraps in bool.must_not if meta.negate is true.
 */
export function filterToEsClause(filter: Filter): Record<string, unknown> | null {
  if (filter.meta.disabled) {
    return null;
  }

  let clause: Record<string, unknown> | null = null;
  const { type, key, params } = filter.meta;

  if (type === 'phrase' || type === 'is') {
    // match_phrase
    if (key) {
      clause = { match_phrase: { [key]: params } };
    }
  } else if (type === 'exists') {
    if (key) {
      clause = { exists: { field: key } };
    }
  } else if (type === 'range') {
    if (key && params && typeof params === 'object') {
      clause = { range: { [key]: params } };
    }
  } else if (type === 'terms' || type === 'is_one_of') {
    if (key) {
      clause = { terms: { [key]: params } };
    }
  } else if (filter.query) {
    // Fallback: use the raw query if provided
    clause = filter.query as Record<string, unknown>;
  }

  if (clause === null) {
    return null;
  }

  if (filter.meta.negate) {
    return { bool: { must_not: [clause] } };
  }

  return clause;
}

/**
 * Converts a Query to an ES query clause.
 * Empty query → match_all. Otherwise → query_string with optional fields.
 */
export function queryToEsClause(
  query: Query,
  searchableFields?: string[]
): Record<string, unknown> {
  if (!query.query || query.query.trim() === '') {
    return { match_all: {} };
  }

  const queryStringParams: Record<string, unknown> = {
    query: query.query,
  };

  if (searchableFields && searchableFields.length > 0) {
    queryStringParams.fields = searchableFields;
  }

  return { query_string: queryStringParams };
}

/**
 * Converts a TimeRange to an ES range filter for the given time field.
 */
export function timeRangeToEsFilter(
  timeRange: TimeRange,
  timeField: string
): Record<string, unknown> {
  return {
    range: {
      [timeField]: {
        gte: timeRange.from,
        lte: timeRange.to,
        format: 'strict_date_optional_time||epoch_millis',
      },
    },
  };
}

/**
 * Combines query, filters, and optional time range into a single ES bool query.
 */
export function buildEsQuery(
  query: Query,
  filters: Filter[],
  timeRange?: TimeRange,
  timeField?: string,
  searchableFields?: string[]
): Record<string, unknown> {
  const must: unknown[] = [];
  const mustNot: unknown[] = [];

  // Add the query clause
  const queryClause = queryToEsClause(query, searchableFields);
  must.push(queryClause);

  // Add filter clauses
  for (const filter of filters) {
    const clause = filterToEsClause(filter);
    if (clause === null) continue;

    // If the clause is already a bool.must_not (negated), extract it
    if (
      filter.meta.negate &&
      !filter.meta.disabled
    ) {
      mustNot.push(...extractMustNot(clause));
    } else {
      must.push(clause);
    }
  }

  // Add time range filter
  if (timeRange && timeField) {
    must.push(timeRangeToEsFilter(timeRange, timeField));
  }

  const boolQuery: Record<string, unknown> = {
    must,
  };

  if (mustNot.length > 0) {
    boolQuery.must_not = mustNot;
  }

  return { bool: boolQuery };
}

function extractMustNot(clause: Record<string, unknown>): unknown[] {
  if (
    clause.bool &&
    typeof clause.bool === 'object' &&
    clause.bool !== null &&
    'must_not' in clause.bool
  ) {
    const mustNot = (clause.bool as Record<string, unknown>).must_not;
    if (Array.isArray(mustNot)) {
      return mustNot;
    }
  }
  return [clause];
}
