import { http } from '../../services/http';

export interface Repository {
  name: string;
  type: string;
  settings?: Record<string, any>;
}

export interface Snapshot {
  repository?: string;
  snapshot: string;
  state?: string;
  indices?: string[];
}

export interface CreateSnapshotRequest {
  repository: string;
  snapshot: string;
  indices?: string[];
}

export interface RestoreRequest {
  repository: string;
  snapshot: string;
  indices?: string[];
}

export async function listRepositories(): Promise<Repository[]> {
  const r = await http.fetch<{ repositories: Repository[] }>('/api/snapshot_restore/repositories');
  return r.repositories || [];
}

export async function putRepository(name: string, repo: Omit<Repository, 'name'>): Promise<void> {
  await http.fetch(`/api/snapshot_restore/repositories/${name}`, { method: 'PUT', body: repo });
}

export async function deleteRepository(name: string): Promise<void> {
  await http.fetch(`/api/snapshot_restore/repositories/${name}`, { method: 'DELETE' });
}

export async function listSnapshots(): Promise<Snapshot[]> {
  const r = await http.fetch<{ snapshots: Snapshot[] }>('/api/snapshot_restore/snapshots');
  return r.snapshots || [];
}

export async function createSnapshot(req: CreateSnapshotRequest): Promise<void> {
  await http.fetch('/api/snapshot_restore/snapshots', { method: 'POST', body: req });
}

export async function restoreSnapshot(req: RestoreRequest): Promise<void> {
  await http.fetch('/api/snapshot_restore/restore', { method: 'POST', body: req });
}
