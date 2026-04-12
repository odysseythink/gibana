// frontend/src/plugins/shared/agg.ts
// Shared ES aggregation query builder for visualizations + dashboards.

export type BucketAggType = 'date_histogram' | 'terms' | 'histogram';
export type MetricAggType = 'count' | 'sum' | 'avg' | 'max' | 'min' | 'cardinality';

export interface BucketConfig {
  type: BucketAggType;
  field: string;
  interval?: string; // for date_histogram / histogram
  size?: number;     // for terms
}

export interface MetricConfig {
  type: MetricAggType;
  field?: string; // not needed for count
  label?: string;
}

export interface VisQuery {
  index: string;
  query?: string;                        // query_string (optional)
  searchableFields?: string[];           // for query_string fields array
  filters?: any[];                       // filter clauses
  timeField?: string;
  timeRange?: { from: string; to: string };
  bucket?: BucketConfig;
  metric: MetricConfig;
  limit?: number;
}

export interface VisDataRow {
  key: string | number;
  keyAsString?: string;
  value: number;
}

export function buildAggQuery(q: VisQuery): { index: string; body: any } {
  const must: any[] = [];
  const filter: any[] = [];

  if (q.query && q.query.trim()) {
    must.push({
      query_string: {
        query: q.query,
        fields: q.searchableFields && q.searchableFields.length > 0 ? q.searchableFields : ['message'],
      },
    });
  }

  if (q.timeField && q.timeRange) {
    filter.push({
      range: {
        [q.timeField]: {
          gte: q.timeRange.from,
          lte: q.timeRange.to,
          format: 'strict_date_optional_time||epoch_millis',
        },
      },
    });
  }

  if (q.filters) {
    for (const f of q.filters) filter.push(f);
  }

  const query =
    must.length === 0 && filter.length === 0
      ? { match_all: {} }
      : { bool: { must, filter } };

  // Build metric agg
  const metricAgg: any = {};
  if (q.metric.type !== 'count') {
    const aggType = q.metric.type === 'cardinality' ? 'cardinality' : q.metric.type;
    metricAgg['metric'] = {
      [aggType]: { field: q.metric.field },
    };
  }

  // Build bucket agg (or skip for metric-only)
  let aggs: any;
  if (q.bucket) {
    const bucketBody: any = {
      [q.bucket.type]: {
        field: q.bucket.field,
      },
    };
    if (q.bucket.type === 'date_histogram') {
      bucketBody.date_histogram.fixed_interval = q.bucket.interval || 'auto';
      if (bucketBody.date_histogram.fixed_interval === 'auto') {
        bucketBody.date_histogram.fixed_interval = '1h';
      }
      bucketBody.date_histogram.min_doc_count = 0;
    } else if (q.bucket.type === 'histogram') {
      bucketBody.histogram.interval = Number(q.bucket.interval || 10);
    } else if (q.bucket.type === 'terms') {
      bucketBody.terms.size = q.bucket.size || 10;
    }
    aggs = {
      bucket: {
        ...bucketBody,
        ...(q.metric.type !== 'count' ? { aggs: metricAgg } : {}),
      },
    };
  } else {
    // Metric-only (no bucket)
    aggs = q.metric.type === 'count' ? undefined : metricAgg;
  }

  return {
    index: q.index,
    body: {
      query,
      size: 0,
      aggs,
    },
  };
}

export function extractRows(resp: any, metricType: MetricAggType): VisDataRow[] {
  if (!resp?.aggregations) {
    // Metric-only count = total hits
    if (metricType === 'count') {
      return [{ key: 'count', value: resp?.hits?.total?.value || 0 }];
    }
    return [];
  }

  // Bucket case
  if (resp.aggregations.bucket) {
    const buckets = resp.aggregations.bucket.buckets || [];
    return buckets.map((b: any) => ({
      key: b.key,
      keyAsString: b.key_as_string,
      value: metricType === 'count' ? b.doc_count : (b.metric?.value ?? 0),
    }));
  }

  // Metric-only case (no bucket)
  if (resp.aggregations.metric) {
    return [{ key: 'metric', value: resp.aggregations.metric.value || 0 }];
  }

  return [];
}
