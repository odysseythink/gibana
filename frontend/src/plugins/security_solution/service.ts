// frontend/src/plugins/security_solution/service.ts
import { http } from '../../services/http';

export type Severity = 'low' | 'medium' | 'high' | 'critical';
export type RuleType = 'query' | 'eql' | 'threshold';
export type SignalStatus = 'open' | 'acknowledged' | 'closed';

export interface DetectionRule {
  id: string;
  name: string;
  description?: string;
  enabled: boolean;
  rule_id?: string;
  type: RuleType;
  query?: string;
  language?: string;
  index?: string[];
  severity: Severity;
  risk_score: number;
  interval?: string;
  tags?: string[];
  created_at?: string;
  updated_at?: string;
  created_by?: string;
  updated_by?: string;
  last_run_at?: string;
  last_run_status?: string;
  last_run_error?: string;
}

export interface Signal {
  id: string;
  rule_id: string;
  rule_name: string;
  severity: Severity;
  risk_score: number;
  status: SignalStatus;
  '@timestamp': string;
  description?: string;
  source_ip?: string;
  dest_ip?: string;
  host_name?: string;
  user_name?: string;
  tags?: string[];
}

export interface Timeline {
  id: string;
  title: string;
  description?: string;
  notes?: string;
  created_at?: string;
  updated_at?: string;
  created_by?: string;
}

// Rules API
export async function listRules(): Promise<DetectionRule[]> {
  const r = await http.fetch<{ rules: DetectionRule[] }>('/api/detection_engine/rules');
  return r.rules || [];
}

export async function getRule(id: string): Promise<DetectionRule> {
  return http.fetch<DetectionRule>(`/api/detection_engine/rules/${id}`);
}

export async function createRule(rule: Partial<DetectionRule>): Promise<DetectionRule> {
  return http.fetch<DetectionRule>('/api/detection_engine/rules', { method: 'POST', body: rule });
}

export async function updateRule(id: string, rule: Partial<DetectionRule>): Promise<DetectionRule> {
  return http.fetch<DetectionRule>(`/api/detection_engine/rules/${id}`, { method: 'PUT', body: rule });
}

export async function deleteRule(id: string): Promise<void> {
  await http.fetch(`/api/detection_engine/rules/${id}`, { method: 'DELETE' });
}

export async function enableRule(id: string): Promise<DetectionRule> {
  return http.fetch<DetectionRule>(`/api/detection_engine/rules/${id}/_enable`, { method: 'POST', body: {} });
}

export async function disableRule(id: string): Promise<DetectionRule> {
  return http.fetch<DetectionRule>(`/api/detection_engine/rules/${id}/_disable`, { method: 'POST', body: {} });
}

// Signals API
export async function listSignals(params?: {
  status?: SignalStatus;
  from?: string;
  to?: string;
}): Promise<{ signals: Signal[]; total: number }> {
  const q = new URLSearchParams();
  if (params?.status) q.set('status', params.status);
  if (params?.from) q.set('from', params.from);
  if (params?.to) q.set('to', params.to);
  const qs = q.toString() ? `?${q}` : '';
  return http.fetch<{ signals: Signal[]; total: number }>(`/api/detection_engine/signals${qs}`);
}

export async function updateSignalStatus(ids: string[], status: SignalStatus): Promise<void> {
  await http.fetch('/api/detection_engine/signals/status', { method: 'POST', body: { ids, status } });
}

// Timelines API
export async function listTimelines(): Promise<Timeline[]> {
  const r = await http.fetch<{ timelines: Timeline[] }>('/api/timeline');
  return r.timelines || [];
}

export async function getTimeline(id: string): Promise<Timeline> {
  return http.fetch<Timeline>(`/api/timeline/${id}`);
}

export async function createTimeline(tl: Partial<Timeline>): Promise<Timeline> {
  return http.fetch<Timeline>('/api/timeline', { method: 'POST', body: tl });
}

export async function updateTimeline(id: string, tl: Partial<Timeline>): Promise<Timeline> {
  return http.fetch<Timeline>(`/api/timeline/${id}`, { method: 'PUT', body: tl });
}

export async function deleteTimeline(id: string): Promise<void> {
  await http.fetch(`/api/timeline/${id}`, { method: 'DELETE' });
}
