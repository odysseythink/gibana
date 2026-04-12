import React from 'react';
import ReactDOM from 'react-dom/client';
import { EuiStat } from '@elastic/eui';
import type { ExpressionRendererDef } from '../../expressions/registry';
import type { Datatable } from '../../expressions/types';

interface MetricConfig {
  data: Datatable;
  title?: string;
  metricField?: string;
  color?: string;
}

function MetricDisplay({ config }: { config: MetricConfig }) {
  const { data, title, metricField } = config;

  const metricCol = metricField ?? data.columns[0]?.id ?? '';
  const value = data.rows[0]?.[metricCol];
  const displayValue = value !== undefined ? String(value) : '—';
  const displayTitle = title ?? data.columns.find((c) => c.id === metricCol)?.name ?? 'Metric';

  return React.createElement(EuiStat, {
    title: displayValue,
    description: displayTitle,
    textAlign: 'center',
  });
}

export const metricRenderer: ExpressionRendererDef = {
  name: 'lens_metric',
  render(domNode, config, handlers) {
    const root = ReactDOM.createRoot(domNode);
    root.render(React.createElement(MetricDisplay, { config: config as MetricConfig }));
    handlers.done();
  },
};
