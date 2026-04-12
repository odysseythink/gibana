import type { AggConfig } from '../types';
import { BUCKET_TYPES, METRIC_TYPES, isCountAgg } from './agg_types';

export class AggConfigs {
  private aggs: AggConfig[];

  constructor(aggs: AggConfig[]) {
    this.aggs = aggs;
  }

  getAll(): AggConfig[] {
    return this.aggs;
  }

  getEnabled(): AggConfig[] {
    return this.aggs.filter((a) => a.enabled);
  }

  getBuckets(): AggConfig[] {
    return this.getEnabled().filter((a) => a.schema === 'bucket');
  }

  getMetrics(): AggConfig[] {
    return this.getEnabled().filter((a) => a.schema === 'metric');
  }

  toDsl(): Record<string, unknown> {
    const buckets = this.getBuckets();
    const metrics = this.getMetrics();

    // Build metric DSL entries
    const metricDsl: Record<string, unknown> = {};
    for (const m of metrics) {
      if (isCountAgg(m.type)) {
        // count uses value_count on _index as a stand-in; actual count comes from doc_count
        metricDsl[m.id] = { value_count: { field: '_index' } };
      } else {
        const typeDef = METRIC_TYPES[m.type as keyof typeof METRIC_TYPES];
        const dslName = typeDef ? typeDef.dslName : m.type;
        metricDsl[m.id] = { [dslName]: { ...m.params } };
      }
    }

    if (buckets.length === 0) {
      // No buckets: return metrics as top-level aggs
      return metricDsl;
    }

    // Build nested bucket DSL from innermost outward
    // The last bucket wraps the metrics; each outer bucket wraps the next
    let inner: Record<string, unknown> = metricDsl;

    for (let i = buckets.length - 1; i >= 0; i--) {
      const b = buckets[i];
      const typeDef = BUCKET_TYPES[b.type as keyof typeof BUCKET_TYPES];
      const dslName = typeDef ? typeDef.dslName : b.type;

      const bucketAgg: Record<string, unknown> = {
        [dslName]: { ...b.params },
      };

      if (Object.keys(inner).length > 0) {
        bucketAgg.aggs = inner;
      }

      inner = { [b.id]: bucketAgg };
    }

    return inner;
  }
}
