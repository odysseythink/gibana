import type { ExpressionFunctionDef } from '../../expressions/registry';
import type { Datatable, ExpressionValueRender } from '../../expressions/types';

export const lensGaugeFunction: ExpressionFunctionDef<
  Datatable,
  { metricField?: string; minValue?: number; maxValue?: number; title?: string },
  ExpressionValueRender
> = {
  name: 'lens_gauge',
  help: 'Renders a gauge chart',
  inputTypes: ['datatable'],
  args: {
    metricField: { types: ['string'], required: false, help: 'Field to display as gauge value' },
    minValue: { types: ['number'], required: false, help: 'Minimum gauge value', default: 0 },
    maxValue: { types: ['number'], required: false, help: 'Maximum gauge value', default: 100 },
    title: { types: ['string'], required: false, help: 'Display title for the gauge' },
  },
  fn(input, args) {
    return {
      type: 'render',
      as: 'lens_gauge',
      value: { data: input, ...args },
    };
  },
};
