import type { ExpressionFunctionDef } from '../../expressions/registry';
import type { Datatable, ExpressionValueRender } from '../../expressions/types';

export const lensHeatmapFunction: ExpressionFunctionDef<
  Datatable,
  { xField?: string; yField?: string; valueField?: string },
  ExpressionValueRender
> = {
  name: 'lens_heatmap',
  help: 'Renders a heatmap chart',
  inputTypes: ['datatable'],
  args: {
    xField: { types: ['string'], required: false, help: 'Field for the X axis' },
    yField: { types: ['string'], required: false, help: 'Field for the Y axis' },
    valueField: { types: ['string'], required: false, help: 'Field for cell value / color intensity' },
  },
  fn(input, args) {
    return {
      type: 'render',
      as: 'lens_heatmap',
      value: { data: input, ...args },
    };
  },
};
