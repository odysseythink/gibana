import { http } from '../../services/http';
import type { RollupJob, RollupJobConfig } from './types';

export async function listJobs(): Promise<RollupJob[]> {
  const r = await http.fetch<{ jobs: RollupJob[] }>('/api/rollup/jobs');
  return r.jobs || [];
}

export async function putJob(id: string, config: RollupJobConfig): Promise<void> {
  await http.fetch(`/api/rollup/jobs/${id}`, {
    method: 'PUT',
    body: config,
  });
}

export async function deleteJob(id: string): Promise<void> {
  await http.fetch(`/api/rollup/jobs/${id}`, { method: 'DELETE' });
}

export async function startJob(id: string): Promise<void> {
  await http.fetch(`/api/rollup/jobs/${id}/_start`, { method: 'POST' });
}

export async function stopJob(id: string): Promise<void> {
  await http.fetch(`/api/rollup/jobs/${id}/_stop`, { method: 'POST' });
}
