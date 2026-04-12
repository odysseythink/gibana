import type { ExpressionFunctionDef } from '../../expressions/registry';
import type { Datatable, ExpressionValueRender } from '../../expressions/types';

export const lensTagcloudFunction: ExpressionFunctionDef<
  Datatable,
  { tagField?: string; weightField?: string; minFontSize?: number; maxFontSize?: number },
  ExpressionValueRender
> = {
  name: 'lens_tagcloud',
  help: 'Renders a tag cloud visualization',
  inputTypes: ['datatable'],
  args: {
    tagField: { types: ['string'], required: false, help: 'Field for tag labels' },
    weightField: { types: ['string'], required: false, help: 'Field for tag weight / size' },
    minFontSize: { types: ['number'], required: false, help: 'Minimum font size in pixels', default: 12 },
    maxFontSize: { types: ['number'], required: false, help: 'Maximum font size in pixels', default: 48 },
  },
  fn(input, args) {
    return {
      type: 'render',
      as: 'lens_tagcloud',
      value: { data: input, ...args },
    };
  },
};
