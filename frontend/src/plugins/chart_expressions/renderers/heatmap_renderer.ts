import React from 'react';
import ReactDOM from 'react-dom/client';
import { Chart, Heatmap, Settings } from '@elastic/charts';
import type { ExpressionRendererDef } from '../../expressions/registry';
import type { Datatable } from '../../expressions/types';

interface HeatmapConfig {
  data: Datatable;
  xField?: string;
  yField?: string;
  valueField?: string;
}

function HeatmapDisplay({ config }: { config: HeatmapConfig }) {
  const { data, xField, yField, valueField } = config;

  const xCol = xField ?? data.columns[0]?.id ?? '';
  const yCol = yField ?? data.columns[1]?.id ?? '';
  const valueCol = valueField ?? data.columns[2]?.id ?? '';

  return React.createElement(
    Chart,
    { size: { width: '100%', height: '100%' } },
    React.createElement(Settings, {}),
    React.createElement(Heatmap, {
      id: 'heatmap',
      colorScale: { type: 'bands', bands: [{ start: 0, end: 1, color: '#006BB4' }] },
      data: data.rows as Record<string, unknown>[],
      xAccessor: xCol,
      yAccessor: yCol,
      valueAccessor: (d: Record<string, unknown>) => Number(d[valueCol]) || 0,
      ySortPredicate: 'alphaAsc',
      xScale: { type: 'ordinal' },
    }),
  );
}

export const heatmapRenderer: ExpressionRendererDef = {
  name: 'lens_heatmap',
  render(domNode, config, handlers) {
    const root = ReactDOM.createRoot(domNode);
    root.render(React.createElement(HeatmapDisplay, { config: config as HeatmapConfig }));
    handlers.done();
  },
};
