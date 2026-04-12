// frontend/src/plugins/visualize/charts/TableChart.tsx
import React from 'react';
import { EuiBasicTable } from '@elastic/eui';
import { VisDataRow } from '../../shared/agg';

export function TableChart({ rows, xLabel, yLabel }: { rows: VisDataRow[]; xLabel?: string; yLabel?: string }) {
  const items = rows.map(r => ({ key: r.keyAsString || String(r.key), value: r.value }));
  const columns = [
    { field: 'key', name: xLabel || 'Key' },
    { field: 'value', name: yLabel || 'Value', render: (v: number) => v.toLocaleString() },
  ];
  return <EuiBasicTable items={items} columns={columns as any} />;
}
