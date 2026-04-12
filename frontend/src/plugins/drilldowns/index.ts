import type { PluginDefinition } from '../../core/plugin-types';

export { DrilldownManager } from './drilldown_manager';
export { buildUrl, executeUrlDrilldown } from './url_drilldown';
export { executeDashboardDrilldown } from './dashboard_drilldown';
export { getDrilldowns, saveDrilldown, deleteDrilldown, generateDrilldownId } from './service';
export type {
  DrilldownConfig,
  DrilldownAction,
  DrilldownContext,
  DrilldownTrigger,
  DrilldownActionType,
  UrlActionConfig,
  DashboardActionConfig,
  DrilldownActionConfig,
} from './types';

export const drilldownsPlugin: PluginDefinition = {
  id: 'drilldowns',
  title: 'Drilldowns',
  dependencies: ['ui_actions', 'embeddable'],
  setup() {
    return {};
  },
  start() {
    return {};
  },
};
