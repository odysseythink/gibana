import React from 'react';
import ReactDOM from 'react-dom/client';
import { Chart, BarSeries, LineSeries, AreaSeries, Axis, Settings, Position } from '@elastic/charts';
import type { ExpressionRendererDef } from '../../expressions/registry';
import type { Datatable } from '../../expressions/types';

interface XYChartConfig {
  data: Datatable;
  seriesType: string;
  legend?: string;
  xAccessor?: string;
  yAccessors?: string[];
}

function XYChart({ config }: { config: XYChartConfig }) {
  const { data, seriesType, legend: legendJson, xAccessor, yAccessors } = config;

  const legendConfig = legendJson ? JSON.parse(legendJson) : { isVisible: true };

  const xCol = xAccessor ?? data.columns[0]?.id ?? '';
  const yColIds = yAccessors ?? data.columns.slice(1).map((c) => c.id);

  const seriesProps = {
    id: 'series',
    xAccessor: xCol,
    yAccessors: yColIds,
    data: data.rows as Record<string, unknown>[],
  };

  const SeriesComponent =
    seriesType === 'line'
      ? LineSeries
      : seriesType === 'area'
        ? AreaSeries
        : BarSeries;

  return React.createElement(
    Chart,
    { size: { width: '100%', height: '100%' } },
    React.createElement(Settings, {
      showLegend: legendConfig.isVisible ?? true,
    }),
    React.createElement(Axis, { id: 'x-axis', position: Position.Bottom }),
    React.createElement(Axis, { id: 'y-axis', position: Position.Left }),
    React.createElement(SeriesComponent, seriesProps),
  );
}

export const xyChartRenderer: ExpressionRendererDef = {
  name: 'lens_xy_chart',
  render(domNode, config, handlers) {
    const root = ReactDOM.createRoot(domNode);
    root.render(React.createElement(XYChart, { config: config as XYChartConfig }));
    handlers.done();
  },
};
