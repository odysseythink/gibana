import type { ExpressionFunctionDef } from '../../expressions/registry';
import type { Datatable, ExpressionValueRender } from '../../expressions/types';

export const lensXyFunction: ExpressionFunctionDef<Datatable, { seriesType: string; legend?: string }, ExpressionValueRender> = {
  name: 'lens_xy_chart',
  help: 'Renders an XY chart (bar, line, or area)',
  inputTypes: ['datatable'],
  args: {
    seriesType: { types: ['string'], required: true, help: 'Chart type: bar, line, or area' },
    legend: { types: ['string'], required: false, help: 'Legend config JSON' },
  },
  fn(input, args) {
    return {
      type: 'render',
      as: 'lens_xy_chart',
      value: { data: input, ...args },
    };
  },
};
