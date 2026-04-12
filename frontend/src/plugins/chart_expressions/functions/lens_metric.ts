import type { ExpressionFunctionDef } from '../../expressions/registry';
import type { Datatable, ExpressionValueRender } from '../../expressions/types';

export const lensMetricFunction: ExpressionFunctionDef<
  Datatable,
  { title?: string; metricField?: string; color?: string },
  ExpressionValueRender
> = {
  name: 'lens_metric',
  help: 'Renders a metric KPI display',
  inputTypes: ['datatable'],
  args: {
    title: { types: ['string'], required: false, help: 'Display title for the metric' },
    metricField: { types: ['string'], required: false, help: 'Field to display as metric value' },
    color: { types: ['string'], required: false, help: 'Color for the metric value' },
  },
  fn(input, args) {
    return {
      type: 'render',
      as: 'lens_metric',
      value: { data: input, ...args },
    };
  },
};
