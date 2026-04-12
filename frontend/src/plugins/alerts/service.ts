// frontend/src/plugins/alerts/service.ts
import { http } from '../../services/http';

export type Comparator = 'gt' | 'lt' | 'eq';

export interface Rule {
  id: string;
  name: string;
  description?: string;
  enabled: boolean;
  scheduleSeconds: number;
  dataViewId: string;
  query?: string;
  timeRangeMinutes: number;
  threshold: number;
  comparator: Comparator;
  webhookUrl: string;
  webhookBody?: string;
  lastRunAt?: string;
  lastStatus?: 'ok' | 'firing' | 'error';
  lastHitCount?: number;
  lastError?: string;
  firedAt?: string;
}

export async function listRules(): Promise<Rule[]> {
  const r = await http.fetch<{ rules: Rule[] }>('/api/alerting/rules');
  return r.rules || [];
}

export async function getRule(id: string): Promise<Rule> {
  return http.fetch<Rule>(`/api/alerting/rules/${id}`);
}

export async function createRule(rule: Partial<Rule>): Promise<Rule> {
  return http.fetch<Rule>('/api/alerting/rules', { method: 'POST', body: rule });
}

export async function updateRule(id: string, rule: Partial<Rule>): Promise<Rule> {
  return http.fetch<Rule>(`/api/alerting/rules/${id}`, { method: 'PUT', body: rule });
}

export async function deleteRule(id: string): Promise<void> {
  await http.fetch(`/api/alerting/rules/${id}`, { method: 'DELETE' });
}

export async function runRuleNow(id: string): Promise<Rule> {
  return http.fetch<Rule>(`/api/alerting/rules/${id}/_run`, { method: 'POST', body: {} });
}
