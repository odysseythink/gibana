export { xyVisualization } from './xy/xy_visualization';
export { XYConfigPanel } from './xy/xy_config_panel';
export { pieVisualization } from './pie/pie_visualization';
export { PieConfigPanel } from './pie/pie_config_panel';
export { datatableVisualization } from './datatable/datatable_visualization';
export { metricVisualization } from './metric/metric_visualization';
export { MetricConfigPanel } from './metric/metric_config_panel';

import { xyVisualization } from './xy/xy_visualization';
import { pieVisualization } from './pie/pie_visualization';
import { datatableVisualization } from './datatable/datatable_visualization';
import { metricVisualization } from './metric/metric_visualization';

export const visualizationTypes = [
  xyVisualization,
  pieVisualization,
  datatableVisualization,
  metricVisualization,
];
