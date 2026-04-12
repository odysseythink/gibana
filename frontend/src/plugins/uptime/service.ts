// frontend/src/plugins/uptime/service.ts
import { http } from '../../services/http';

export type MonitorType = 'http' | 'tcp';
export type MonitorStatus = 'up' | 'down';

export interface Monitor {
  id: string;
  name: string;
  type: MonitorType;
  enabled: boolean;
  intervalSeconds: number;
  timeoutSeconds: number;
  url?: string;
  expectedStatusCode?: number;
  host?: string;
  port?: number;
  lastCheckAt?: string;
  lastStatus?: MonitorStatus;
  lastLatencyMs?: number;
  lastError?: string;
}

export async function listMonitors(): Promise<Monitor[]> {
  const r = await http.fetch<{ monitors: Monitor[] }>('/api/uptime/monitors');
  return r.monitors || [];
}

export async function getMonitor(id: string): Promise<Monitor> {
  return http.fetch<Monitor>(`/api/uptime/monitors/${id}`);
}

export async function createMonitor(m: Partial<Monitor>): Promise<Monitor> {
  return http.fetch<Monitor>('/api/uptime/monitors', { method: 'POST', body: m });
}

export async function updateMonitor(id: string, m: Partial<Monitor>): Promise<Monitor> {
  return http.fetch<Monitor>(`/api/uptime/monitors/${id}`, { method: 'PUT', body: m });
}

export async function deleteMonitor(id: string): Promise<void> {
  await http.fetch(`/api/uptime/monitors/${id}`, { method: 'DELETE' });
}

export async function runMonitorNow(id: string): Promise<Monitor> {
  return http.fetch<Monitor>(`/api/uptime/monitors/${id}/_run`, { method: 'POST', body: {} });
}

// Check results — queried from the .uptime-data index via the search proxy
export interface CheckResult {
  '@timestamp': string;
  epoch_ms: number;
  monitor_id: string;
  monitor_name: string;
  type: string;
  status: MonitorStatus;
  latency_ms: number;
  status_code?: number;
  url?: string;
  host?: string;
  port?: number;
  error?: string;
}

export async function recentResults(monitorId: string, sinceMs: number): Promise<CheckResult[]> {
  const body = {
    query: {
      bool: {
        filter: [
          { term: { monitor_id: monitorId } },
          { range: { epoch_ms: { gte: sinceMs } } },
        ],
      },
    },
    sort: [{ epoch_ms: { order: 'desc' } }],
    size: 200,
  };
  const r = await http.fetch<{ hits: { hits: Array<{ _source: CheckResult }> } }>(
    '/internal/search/es',
    { method: 'POST', body: { index: '.uptime-data', body } }
  );
  return (r.hits?.hits || []).map(h => h._source);
}
