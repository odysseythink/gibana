import type { ExpressionFunctionDef } from '../../expressions/registry';
import type { Datatable, ExpressionValueRender } from '../../expressions/types';

export const lensPieFunction: ExpressionFunctionDef<
  Datatable,
  { shape?: string; sliceField?: string; metricField?: string },
  ExpressionValueRender
> = {
  name: 'lens_pie_chart',
  help: 'Renders a pie or donut chart',
  inputTypes: ['datatable'],
  args: {
    shape: { types: ['string'], required: false, help: 'Chart shape: pie or donut' },
    sliceField: { types: ['string'], required: false, help: 'Field used for slice grouping' },
    metricField: { types: ['string'], required: false, help: 'Field used for slice size' },
  },
  fn(input, args) {
    return {
      type: 'render',
      as: 'lens_pie_chart',
      value: { data: input, ...args },
    };
  },
};
