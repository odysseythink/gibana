import React from 'react';
import ReactDOM from 'react-dom/client';
import { EuiProgress, EuiText, EuiFlexGroup, EuiFlexItem } from '@elastic/eui';
import type { ExpressionRendererDef } from '../../expressions/registry';
import type { Datatable } from '../../expressions/types';

interface GaugeConfig {
  data: Datatable;
  metricField?: string;
  minValue?: number;
  maxValue?: number;
  title?: string;
}

function GaugeDisplay({ config }: { config: GaugeConfig }) {
  const { data, metricField, minValue = 0, maxValue = 100, title } = config;

  const metricCol = metricField ?? data.columns[0]?.id ?? '';
  const rawValue = data.rows[0]?.[metricCol];
  const value = rawValue !== undefined ? Number(rawValue) : 0;
  const displayTitle = title ?? data.columns.find((c) => c.id === metricCol)?.name ?? 'Gauge';

  return React.createElement(
    EuiFlexGroup,
    { direction: 'column', alignItems: 'center', gutterSize: 's' },
    React.createElement(
      EuiFlexItem,
      null,
      React.createElement(EuiText, { size: 's' }, React.createElement('strong', null, displayTitle)),
    ),
    React.createElement(
      EuiFlexItem,
      { style: { width: '100%' } },
      React.createElement(EuiProgress, {
        value,
        max: maxValue - minValue,
        size: 'l',
        label: displayTitle,
        valueText: `${value}`,
      }),
    ),
  );
}

export const gaugeRenderer: ExpressionRendererDef = {
  name: 'lens_gauge',
  render(domNode, config, handlers) {
    const root = ReactDOM.createRoot(domNode);
    root.render(React.createElement(GaugeDisplay, { config: config as GaugeConfig }));
    handlers.done();
  },
};
