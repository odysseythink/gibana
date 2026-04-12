import React from 'react';
import ReactDOM from 'react-dom/client';
import { Chart, Partition, PartitionLayout, Settings } from '@elastic/charts';
import type { ExpressionRendererDef } from '../../expressions/registry';
import type { Datatable } from '../../expressions/types';

interface PieChartConfig {
  data: Datatable;
  shape?: string; // 'pie' | 'donut'
  sliceField?: string;
  metricField?: string;
}

function PieChart({ config }: { config: PieChartConfig }) {
  const { data, shape, sliceField, metricField } = config;

  const sliceCol = sliceField ?? data.columns[0]?.id ?? '';
  const metricCol = metricField ?? data.columns[1]?.id ?? '';
  const layout =
    shape === 'donut' ? PartitionLayout.sunburst : PartitionLayout.sunburst;

  return React.createElement(
    Chart,
    { size: { width: '100%', height: '100%' } },
    React.createElement(Settings, {}),
    React.createElement(Partition as any, {
      id: 'pie',
      data: data.rows as Record<string, unknown>[],
      layout,
      valueAccessor: (d: Record<string, unknown>) => Number(d[metricCol]) || 0,
      layers: [
        {
          groupByRollup: (d: Record<string, unknown>) => d[sliceCol],
        },
      ],
    }),
  );
}

export const pieChartRenderer: ExpressionRendererDef = {
  name: 'lens_pie_chart',
  render(domNode, config, handlers) {
    const root = ReactDOM.createRoot(domNode);
    root.render(React.createElement(PieChart, { config: config as PieChartConfig }));
    handlers.done();
  },
};
