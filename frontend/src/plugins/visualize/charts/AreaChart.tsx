// frontend/src/plugins/visualize/charts/AreaChart.tsx
import React from 'react';
import { Chart, AreaSeries, Axis, Position, ScaleType, Settings } from '@elastic/charts';
import { VisDataRow } from '../../shared/agg';

export function AreaChart({ rows, xLabel, yLabel, isTime }: { rows: VisDataRow[]; xLabel?: string; yLabel?: string; isTime?: boolean }) {
  const data = rows.map(r => ({ x: r.key, y: r.value }));
  return (
    <div style={{ height: '100%', width: '100%' }}>
      <Chart>
        <Settings showLegend={false} />
        <Axis
          id="bottom"
          position={Position.Bottom}
          title={xLabel}
          tickFormat={isTime ? (t: any) => new Date(t).toLocaleString() : undefined}
        />
        <Axis id="left" position={Position.Left} title={yLabel} />
        <AreaSeries
          id="data"
          xScaleType={isTime ? ScaleType.Time : ScaleType.Ordinal}
          yScaleType={ScaleType.Linear}
          xAccessor="x"
          yAccessors={['y']}
          data={data}
        />
      </Chart>
    </div>
  );
}
