import type { PluginDefinition } from '../../core/plugin-types';
import { ESQLVariablesService } from './variables_service';

export type { AggregateQuery, ESQLEditorProps, ESQLVariable } from './types';
export { ESQLEditor } from './esql_editor';
export { ESQLVariablesService } from './variables_service';

// Module-level singleton — created once at setup, shared with start.
const variablesService = new ESQLVariablesService();

export interface ESQLSetupContract {
  variablesService: ESQLVariablesService;
}

export interface ESQLStartContract {
  variablesService: ESQLVariablesService;
}

export const esqlPlugin: PluginDefinition<ESQLSetupContract, ESQLStartContract> = {
  id: 'esql',
  title: 'ES|QL',
  dependencies: ['data'],
  setup(_core) {
    return { variablesService };
  },
  start(_core) {
    return { variablesService };
  },
};
