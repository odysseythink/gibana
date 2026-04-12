// frontend/src/plugins/dashboard/service.ts
import { http } from '../../services/http';
import { Dashboard, Panel } from './types';

export type { Dashboard } from './types';

interface RawSavedObj {
  id: string;
  attributes: {
    title: string;
    description?: string;
    panels: Panel[];
    timeRange?: { from: string; to: string };
    query?: string;
  };
}

function toDashboard(obj: RawSavedObj): Dashboard {
  return {
    id: obj.id,
    title: obj.attributes.title,
    description: obj.attributes.description,
    panels: obj.attributes.panels || [],
    timeRange: obj.attributes.timeRange,
    query: obj.attributes.query,
  };
}

export async function listDashboards(): Promise<Dashboard[]> {
  const r = await http.fetch<{ saved_objects: RawSavedObj[] }>('/api/saved_objects/_find?type=dashboard&per_page=200');
  return (r.saved_objects || []).map(toDashboard);
}

export async function getDashboard(id: string): Promise<Dashboard> {
  const r = await http.fetch<RawSavedObj>(`/api/saved_objects/dashboard/${id}`);
  return toDashboard(r);
}

export async function saveDashboard(dash: Dashboard): Promise<Dashboard> {
  const attributes = {
    title: dash.title,
    description: dash.description || '',
    panels: dash.panels,
    timeRange: dash.timeRange,
    query: dash.query,
  };
  if (dash.id) {
    const r = await http.fetch<RawSavedObj>(`/api/saved_objects/dashboard/${dash.id}`, {
      method: 'PUT',
      body: { attributes },
    });
    return toDashboard(r);
  }
  const r = await http.fetch<RawSavedObj>('/api/saved_objects/dashboard', {
    method: 'POST',
    body: { attributes },
  });
  return toDashboard(r);
}

export async function deleteDashboard(id: string): Promise<void> {
  await http.fetch(`/api/saved_objects/dashboard/${id}`, { method: 'DELETE' });
}
