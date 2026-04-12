import { http } from '../../services/http';

export interface Space {
  id: string;
  name: string;
  description?: string;
  color?: string;
  initials?: string;
  disabledFeatures?: string[];
}

export async function listSpaces(): Promise<Space[]> {
  return http.fetch<Space[]>('/api/spaces/space');
}

export async function getSpace(id: string): Promise<Space> {
  return http.fetch<Space>(`/api/spaces/space/${id}`);
}

export async function createSpace(sp: Space): Promise<Space> {
  return http.fetch<Space>('/api/spaces/space', { method: 'POST', body: sp });
}

export async function updateSpace(sp: Space): Promise<Space> {
  return http.fetch<Space>(`/api/spaces/space/${sp.id}`, { method: 'PUT', body: sp });
}

export async function deleteSpace(id: string): Promise<void> {
  await http.fetch(`/api/spaces/space/${id}`, { method: 'DELETE' });
}
