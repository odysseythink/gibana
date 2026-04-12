import { http } from '../../services/http';
import type { Transform } from './types';

export async function listTransforms(): Promise<Transform[]> {
  const r = await http.fetch<{ transforms: Transform[] }>('/api/transform/transforms');
  return r.transforms || [];
}

export async function putTransform(id: string, body: Record<string, unknown>): Promise<void> {
  await http.fetch(`/api/transform/transforms/${id}`, {
    method: 'PUT',
    body,
  });
}

export async function deleteTransform(id: string): Promise<void> {
  await http.fetch(`/api/transform/transforms/${id}`, { method: 'DELETE' });
}

export async function startTransform(id: string): Promise<void> {
  await http.fetch(`/api/transform/transforms/${id}/_start`, { method: 'POST' });
}

export async function stopTransform(id: string): Promise<void> {
  await http.fetch(`/api/transform/transforms/${id}/_stop`, { method: 'POST' });
}
