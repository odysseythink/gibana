import type { PluginDefinition } from '../../core/plugin-types';
import { ExpressionsRegistry } from './registry';

export { parse } from './parser';
export { ExpressionExecutor } from './executor';
export { ExpressionsRegistry } from './registry';
export { ReactExpressionRenderer } from './expression-renderer';
export type { ExpressionAST, ExpressionASTFunction, ExpressionASTArgument } from './ast';
export type { Datatable, DatatableColumn, ColumnMeta, DatatableRow, DatatableMeta, ExpressionValueRender } from './types';
export type { ExpressionFunctionDef, ExpressionRendererDef, RenderHandlers } from './registry';

export const expressionsRegistry = new ExpressionsRegistry();

export const expressionsPlugin: PluginDefinition = {
  id: 'expressions',
  title: 'Expressions',
  dependencies: [],
  setup: () => ({ registry: expressionsRegistry }),
  start: () => ({ registry: expressionsRegistry }),
};
