import type { DrilldownConfig } from './types';

// In-memory store for drilldown configs (panel-level saved object attributes)
const drilldownStore = new Map<string, DrilldownConfig[]>();

function getPanelKey(panelId: string): string {
  return `drilldowns:${panelId}`;
}

export function getDrilldowns(panelId: string): DrilldownConfig[] {
  return drilldownStore.get(getPanelKey(panelId)) ?? [];
}

export function saveDrilldown(panelId: string, config: DrilldownConfig): void {
  const key = getPanelKey(panelId);
  const existing = drilldownStore.get(key) ?? [];
  const idx = existing.findIndex((d) => d.id === config.id);
  if (idx >= 0) {
    existing[idx] = config;
    drilldownStore.set(key, [...existing]);
  } else {
    drilldownStore.set(key, [...existing, { ...config, panelId }]);
  }
}

export function deleteDrilldown(panelId: string, drilldownId: string): void {
  const key = getPanelKey(panelId);
  const existing = drilldownStore.get(key) ?? [];
  drilldownStore.set(
    key,
    existing.filter((d) => d.id !== drilldownId)
  );
}

export function clearDrilldowns(panelId: string): void {
  drilldownStore.delete(getPanelKey(panelId));
}

export function generateDrilldownId(): string {
  return `drilldown_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}
