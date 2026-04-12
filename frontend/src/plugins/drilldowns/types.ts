export type DrilldownActionType = 'url' | 'dashboard';

export type DrilldownTrigger = 'VALUE_CLICK' | 'SELECT_RANGE';

export interface UrlActionConfig {
  type: 'url';
  urlTemplate: string;
  openInNewTab: boolean;
}

export interface DashboardActionConfig {
  type: 'dashboard';
  dashboardId: string;
  useCurrentFilters: boolean;
  useCurrentDateRange: boolean;
}

export type DrilldownActionConfig = UrlActionConfig | DashboardActionConfig;

export interface DrilldownConfig {
  id: string;
  name: string;
  trigger: DrilldownTrigger;
  action: DrilldownActionConfig;
  panelId?: string;
}

export interface DrilldownContext {
  value?: unknown;
  range?: { from: unknown; to: unknown };
  filters?: Array<Record<string, unknown>>;
  timeRange?: { from: string; to: string };
}

export interface DrilldownAction {
  id: string;
  drilldown: DrilldownConfig;
  execute: (context: DrilldownContext) => void;
}
