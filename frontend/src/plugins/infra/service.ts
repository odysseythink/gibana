import { http } from '../../services/http';

export interface Host {
  id: string;
  name: string;
  ip?: string;
  os?: string;
  cpuPercent: number;
  memPercent: number;
  diskPercent: number;
  lastSeen?: string;
}

export interface MetricPoint {
  timestamp: string;
  value: number;
}

export interface HostMetrics {
  hostId: string;
  cpu: MetricPoint[];
  memory: MetricPoint[];
  disk: MetricPoint[];
}

export interface Container {
  id: string;
  name: string;
  image?: string;
  runtime?: string;
  cpuPercent: number;
  memPercent: number;
  status?: string;
}

export async function listHosts(): Promise<Host[]> {
  const res = await http.fetch<{ hosts: Host[] }>('/api/infra/hosts');
  return res.hosts ?? [];
}

export async function getHostMetrics(id: string): Promise<HostMetrics> {
  return http.fetch<HostMetrics>(`/api/infra/hosts/${encodeURIComponent(id)}/metrics`);
}
