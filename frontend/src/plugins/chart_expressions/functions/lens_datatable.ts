import type { ExpressionFunctionDef } from '../../expressions/registry';
import type { Datatable, ExpressionValueRender } from '../../expressions/types';

export const lensDatatableFunction: ExpressionFunctionDef<
  Datatable,
  Record<string, never>,
  ExpressionValueRender
> = {
  name: 'lens_datatable',
  help: 'Renders a data table',
  inputTypes: ['datatable'],
  args: {},
  fn(input, _args) {
    return {
      type: 'render',
      as: 'lens_datatable',
      value: { data: input },
    };
  },
};
