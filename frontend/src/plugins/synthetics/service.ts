import { http } from '../../services/http';

export type MonitorType = 'http' | 'tcp' | 'browser';

export interface Monitor {
  id: string;
  name: string;
  type: MonitorType;
  enabled: boolean;
  url?: string;
  host?: string;
  port?: number;
  script?: string;
  intervalSeconds: number;
  timeoutSeconds: number;
  tags?: string[];
  lastStatus?: string;
  lastCheckAt?: string;
  uptimePercent: number;
}

export interface CheckResult {
  id: string;
  monitorId: string;
  monitorName: string;
  timestamp: string;
  status: 'up' | 'down';
  durationMs: number;
  error?: string;
  screenshot?: string;
}

export async function listMonitors(): Promise<Monitor[]> {
  const res = await http.fetch<{ monitors: Monitor[] }>('/api/synthetics/monitors');
  return res.monitors ?? [];
}

export async function createMonitor(m: Omit<Monitor, 'id'>): Promise<Monitor> {
  return http.fetch<Monitor>('/api/synthetics/monitors', { method: 'POST', body: m });
}

export async function listResults(monitorId: string): Promise<CheckResult[]> {
  const res = await http.fetch<{ results: CheckResult[] }>(
    `/api/synthetics/monitors/${encodeURIComponent(monitorId)}/results`
  );
  return res.results ?? [];
}
