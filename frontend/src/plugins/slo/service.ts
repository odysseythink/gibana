import { http } from '../../services/http';
import type { SLO } from './types';
export type { SLO } from './types';

const BASE = '/api/saved_objects';

export async function listSLOs(): Promise<SLO[]> {
  const res = await http.fetch<{ saved_objects: Array<{ id: string; attributes: Record<string, unknown> }> }>(
    `${BASE}/_find?type=slo&per_page=500`
  );
  return (res.saved_objects ?? []).map(attrsToSLO);
}

export async function getSLO(id: string): Promise<SLO> {
  const res = await http.fetch<{ id: string; attributes: Record<string, unknown> }>(`${BASE}/slo/${id}`);
  return attrsToSLO(res);
}

export async function createSLO(slo: Omit<SLO, 'id'>): Promise<SLO> {
  const res = await http.fetch<{ id: string; attributes: Record<string, unknown> }>(`${BASE}/slo`, {
    method: 'POST',
    body: { attributes: sloToAttrs(slo) },
  });
  return attrsToSLO(res);
}

export async function updateSLO(id: string, slo: Omit<SLO, 'id'>): Promise<SLO> {
  const res = await http.fetch<{ id: string; attributes: Record<string, unknown> }>(`${BASE}/slo/${id}`, {
    method: 'PUT',
    body: { attributes: sloToAttrs(slo) },
  });
  return attrsToSLO(res);
}

export async function deleteSLO(id: string): Promise<void> {
  await http.fetch(`${BASE}/slo/${id}`, { method: 'DELETE' });
}

function sloToAttrs(slo: Omit<SLO, 'id'>): Record<string, unknown> {
  return {
    name: slo.name,
    description: slo.description ?? '',
    indicatorType: slo.indicatorType,
    target: slo.target,
    timeWindowDuration: slo.timeWindow.duration,
    timeWindowUnit: slo.timeWindow.unit,
    budgetingMethod: slo.budgetingMethod,
  };
}

function attrsToSLO(obj: { id: string; attributes: Record<string, unknown> }): SLO {
  const a = obj.attributes;
  return {
    id: obj.id,
    name: (a.name as string) ?? '',
    description: (a.description as string) ?? '',
    indicatorType: (a.indicatorType as SLO['indicatorType']) ?? 'sli_custom',
    target: (a.target as number) ?? 0.99,
    timeWindow: {
      duration: (a.timeWindowDuration as number) ?? 30,
      unit: (a.timeWindowUnit as SLO['timeWindow']['unit']) ?? 'd',
    },
    budgetingMethod: (a.budgetingMethod as SLO['budgetingMethod']) ?? 'occurrences',
    sliValue: a.sliValue as number | undefined,
    burnRate: a.burnRate as number | undefined,
    status: a.status as SLO['status'] | undefined,
  };
}
