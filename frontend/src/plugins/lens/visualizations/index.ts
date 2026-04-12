export { xyVisualization } from './xy/xy_visualization';
export { XYConfigPanel } from './xy/xy_config_panel';
export { pieVisualization } from './pie/pie_visualization';
export { PieConfigPanel } from './pie/pie_config_panel';
export { datatableVisualization } from './datatable/datatable_visualization';
export { metricVisualization } from './metric/metric_visualization';
export { MetricConfigPanel } from './metric/metric_config_panel';
export { gaugeVisualization } from './gauge/gauge_visualization';
export { GaugeConfigPanel } from './gauge/gauge_config_panel';
export { heatmapVisualization } from './heatmap/heatmap_visualization';
export { HeatmapConfigPanel } from './heatmap/heatmap_config_panel';
export { tagcloudVisualization } from './tagcloud/tagcloud_visualization';
export { TagcloudConfigPanel } from './tagcloud/tagcloud_config_panel';

import { xyVisualization } from './xy/xy_visualization';
import { pieVisualization } from './pie/pie_visualization';
import { datatableVisualization } from './datatable/datatable_visualization';
import { metricVisualization } from './metric/metric_visualization';
import { gaugeVisualization } from './gauge/gauge_visualization';
import { heatmapVisualization } from './heatmap/heatmap_visualization';
import { tagcloudVisualization } from './tagcloud/tagcloud_visualization';

export const visualizationTypes = [
  xyVisualization,
  pieVisualization,
  datatableVisualization,
  metricVisualization,
  gaugeVisualization,
  heatmapVisualization,
  tagcloudVisualization,
];
