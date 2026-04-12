// frontend/src/plugins/visualize/charts/PieChart.tsx
import React from 'react';
import { Chart, Partition, PartitionLayout, Settings } from '@elastic/charts';
import { VisDataRow } from '../../shared/agg';

export function PieChart({ rows }: { rows: VisDataRow[] }) {
  const data = rows.map(r => ({ label: String(r.keyAsString || r.key), value: r.value }));
  return (
    <div style={{ height: '100%', width: '100%' }}>
      <Chart>
        <Settings />
        <Partition
          id="pie"
          data={data}
          layout={PartitionLayout.sunburst}
          valueAccessor={(d: any) => d.value}
          layers={[
            {
              groupByRollup: (d: any) => d.label,
              shape: {
                fillColor: (_k: any, i: number) => ['#006BB8', '#017D73', '#F5A700', '#BD271E', '#6092C0'][i % 5],
              },
            },
          ]}
        />
      </Chart>
    </div>
  );
}
