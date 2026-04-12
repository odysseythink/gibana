import React from 'react';
import { Chart, BarSeries, Axis, Position, ScaleType, Settings } from '@elastic/charts';
import { EuiPanel, EuiText } from '@elastic/eui';

interface HistogramProps {
  buckets: Array<{ key: number; key_as_string: string; doc_count: number }>;
}

export function Histogram({ buckets }: HistogramProps) {
  if (buckets.length === 0) {
    return null;
  }

  const data = buckets.map(b => ({ x: b.key, y: b.doc_count }));
  const total = buckets.reduce((sum, b) => sum + b.doc_count, 0);

  return (
    <EuiPanel paddingSize="s" hasBorder>
      <EuiText size="xs" color="subdued">
        {total.toLocaleString()} hits
      </EuiText>
      <div style={{ height: 120 }}>
        <Chart>
          <Settings showLegend={false} />
          <Axis
            id="bottom"
            position={Position.Bottom}
            tickFormat={t => new Date(t).toLocaleTimeString()}
          />
          <Axis id="left" position={Position.Left} />
          <BarSeries
            id="docs"
            xScaleType={ScaleType.Time}
            yScaleType={ScaleType.Linear}
            xAccessor="x"
            yAccessors={['y']}
            data={data}
          />
        </Chart>
      </div>
    </EuiPanel>
  );
}
