import type { AggConfig } from '../types';
import type { Datatable, DatatableColumn, DatatableRow } from '../../expressions/types';
import { isCountAgg } from './agg_types';

export function tabifyAggResponse(
  aggs: AggConfig[],
  aggResponse: Record<string, unknown>
): Datatable {
  const enabledAggs = aggs.filter((a) => a.enabled);
  const buckets = enabledAggs.filter((a) => a.schema === 'bucket');
  const metrics = enabledAggs.filter((a) => a.schema === 'metric');

  // Build columns
  const columns: DatatableColumn[] = [];

  for (const b of buckets) {
    columns.push({
      id: b.id,
      name: b.label ?? `${b.type}(${String(b.params.field ?? '')})`,
      meta: { type: b.type === 'date_histogram' ? 'date' : 'string', field: String(b.params.field ?? '') },
    });
  }

  for (const m of metrics) {
    columns.push({
      id: m.id,
      name: m.label ?? (isCountAgg(m.type) ? 'Count' : `${m.type}(${String(m.params.field ?? '')})`),
      meta: { type: 'number', field: isCountAgg(m.type) ? undefined : String(m.params.field ?? '') },
    });
  }

  const rows: DatatableRow[] = [];

  if (buckets.length === 0) {
    // Metric-only: single row
    const row: DatatableRow = {};
    for (const m of metrics) {
      const aggResult = aggResponse[m.id] as Record<string, unknown> | undefined;
      if (isCountAgg(m.type)) {
        row[m.id] = (aggResponse['doc_count'] as number | undefined) ?? 0;
      } else if (aggResult !== undefined) {
        row[m.id] = aggResult['value'];
      } else {
        row[m.id] = null;
      }
    }
    rows.push(row);
  } else {
    // Bucket response: navigate to the primary bucket's buckets array
    const primaryBucket = buckets[0];
    const primaryAggResult = aggResponse[primaryBucket.id] as
      | { buckets: Array<Record<string, unknown>> }
      | undefined;

    if (primaryAggResult && Array.isArray(primaryAggResult.buckets)) {
      for (const bucket of primaryAggResult.buckets) {
        const row: DatatableRow = {};

        // Extract primary bucket key
        row[primaryBucket.id] =
          bucket['key_as_string'] !== undefined ? bucket['key_as_string'] : bucket['key'];

        // Handle nested buckets if present
        for (let i = 1; i < buckets.length; i++) {
          const nestedBucket = buckets[i];
          const nestedResult = bucket[nestedBucket.id] as
            | { buckets: Array<Record<string, unknown>> }
            | undefined;
          if (nestedResult && Array.isArray(nestedResult.buckets) && nestedResult.buckets.length > 0) {
            row[nestedBucket.id] =
              nestedResult.buckets[0]['key_as_string'] !== undefined
                ? nestedResult.buckets[0]['key_as_string']
                : nestedResult.buckets[0]['key'];
          } else {
            row[nestedBucket.id] = null;
          }
        }

        // Extract metric values from this bucket
        for (const m of metrics) {
          if (isCountAgg(m.type)) {
            row[m.id] = bucket['doc_count'] as number | undefined ?? 0;
          } else {
            const metricResult = bucket[m.id] as Record<string, unknown> | undefined;
            row[m.id] = metricResult !== undefined ? metricResult['value'] : null;
          }
        }

        rows.push(row);
      }
    }
  }

  return {
    type: 'datatable',
    columns,
    rows,
  };
}
