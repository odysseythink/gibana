import type { DrilldownContext } from './types';

export interface DashboardDrilldownOptions {
  dashboardId: string;
  useCurrentFilters: boolean;
  useCurrentDateRange: boolean;
}

/**
 * Navigates to a target dashboard, optionally carrying over current filters
 * and time range as URL state.
 */
export function executeDashboardDrilldown(
  options: DashboardDrilldownOptions,
  context: DrilldownContext,
  navigate: (path: string) => void
): void {
  const { dashboardId, useCurrentFilters, useCurrentDateRange } = options;

  const params = new URLSearchParams();

  if (useCurrentFilters && context.filters && context.filters.length > 0) {
    params.set('filters', JSON.stringify(context.filters));
  }

  if (useCurrentDateRange && context.timeRange) {
    params.set('timeFrom', context.timeRange.from);
    params.set('timeTo', context.timeRange.to);
  }

  if (context.value !== undefined) {
    params.set('drilldownValue', String(context.value));
  }

  const query = params.toString();
  const path = `/app/dashboards/view/${dashboardId}${query ? `?${query}` : ''}`;
  navigate(path);
}
