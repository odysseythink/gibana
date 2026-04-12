// frontend/src/plugins/watcher/service.ts
import { http } from '../../services/http';

export interface Watch {
  _id: string;
  status?: Record<string, unknown>;
  watch?: Record<string, unknown>;
}

export async function listWatches(): Promise<Watch[]> {
  const r = await http.fetch<{ watches: Watch[] }>('/api/watcher/watches');
  return r.watches || [];
}

export async function putWatch(id: string, watch: Record<string, unknown>): Promise<unknown> {
  return http.fetch(`/api/watcher/watches/${id}`, { method: 'PUT', body: watch });
}

export async function deleteWatch(id: string): Promise<void> {
  await http.fetch(`/api/watcher/watches/${id}`, { method: 'DELETE' });
}

export async function getWatchHistory(id: string): Promise<unknown> {
  return http.fetch(`/api/watcher/watches/${id}/history`);
}

export async function executeWatch(id: string): Promise<unknown> {
  return http.fetch(`/api/watcher/watches/${id}/_execute`, { method: 'POST', body: {} });
}
