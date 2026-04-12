import type { PluginDefinition } from '../../core/plugin-types';
import { expressionsRegistry } from '../expressions';

// Renderers
import { xyChartRenderer } from './renderers/xy_chart_renderer';
import { pieChartRenderer } from './renderers/pie_chart_renderer';
import { metricRenderer } from './renderers/metric_renderer';
import { datatableRenderer } from './renderers/datatable_renderer';
import { gaugeRenderer } from './renderers/gauge_renderer';
import { heatmapRenderer } from './renderers/heatmap_renderer';
import { tagcloudRenderer } from './renderers/tagcloud_renderer';

// Expression functions
import { lensXyFunction } from './functions/lens_xy';
import { lensPieFunction } from './functions/lens_pie';
import { lensMetricFunction } from './functions/lens_metric';
import { lensDatatableFunction } from './functions/lens_datatable';
import { lensGaugeFunction } from './functions/lens_gauge';
import { lensHeatmapFunction } from './functions/lens_heatmap';
import { lensTagcloudFunction } from './functions/lens_tagcloud';

export { xyChartRenderer } from './renderers/xy_chart_renderer';
export { pieChartRenderer } from './renderers/pie_chart_renderer';
export { metricRenderer } from './renderers/metric_renderer';
export { datatableRenderer } from './renderers/datatable_renderer';
export { gaugeRenderer } from './renderers/gauge_renderer';
export { heatmapRenderer } from './renderers/heatmap_renderer';
export { tagcloudRenderer } from './renderers/tagcloud_renderer';

export { lensXyFunction } from './functions/lens_xy';
export { lensPieFunction } from './functions/lens_pie';
export { lensMetricFunction } from './functions/lens_metric';
export { lensDatatableFunction } from './functions/lens_datatable';
export { lensGaugeFunction } from './functions/lens_gauge';
export { lensHeatmapFunction } from './functions/lens_heatmap';
export { lensTagcloudFunction } from './functions/lens_tagcloud';

export type { ChartExpressionConfig } from './types';

export const chartExpressionsPlugin: PluginDefinition = {
  id: 'chart_expressions',
  title: 'Chart Expressions',
  dependencies: ['expressions'],
  setup(_core) {
    // Register all expression functions
    expressionsRegistry.registerFunction(lensXyFunction);
    expressionsRegistry.registerFunction(lensPieFunction);
    expressionsRegistry.registerFunction(lensMetricFunction);
    expressionsRegistry.registerFunction(lensDatatableFunction);
    expressionsRegistry.registerFunction(lensGaugeFunction);
    expressionsRegistry.registerFunction(lensHeatmapFunction);
    expressionsRegistry.registerFunction(lensTagcloudFunction);

    // Register all renderers
    expressionsRegistry.registerRenderer(xyChartRenderer);
    expressionsRegistry.registerRenderer(pieChartRenderer);
    expressionsRegistry.registerRenderer(metricRenderer);
    expressionsRegistry.registerRenderer(datatableRenderer);
    expressionsRegistry.registerRenderer(gaugeRenderer);
    expressionsRegistry.registerRenderer(heatmapRenderer);
    expressionsRegistry.registerRenderer(tagcloudRenderer);

    return {};
  },
  start: () => ({}),
};
