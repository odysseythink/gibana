// frontend/src/plugins/data_views/service.ts
import { http } from '../../services/http';

export interface DataView {
  id?: string;
  title: string;
  name?: string;
  timeFieldName?: string;
}

export async function listDataViews(): Promise<DataView[]> {
  const resp = await http.fetch<{ data_view: DataView[] }>('/api/data_views');
  return resp.data_view || [];
}

export async function getDataView(id: string): Promise<DataView> {
  const resp = await http.fetch<{ data_view: DataView }>(`/api/data_views/data_view/${id}`);
  return resp.data_view;
}

export async function createDataView(dv: DataView): Promise<DataView> {
  const resp = await http.fetch<{ data_view: DataView }>('/api/data_views/data_view', {
    method: 'POST',
    body: { data_view: dv },
  });
  return resp.data_view;
}

export async function updateDataView(id: string, dv: DataView): Promise<DataView> {
  const resp = await http.fetch<{ data_view: DataView }>(`/api/data_views/data_view/${id}`, {
    method: 'PUT',
    body: { data_view: dv },
  });
  return resp.data_view;
}

export async function deleteDataView(id: string): Promise<void> {
  await http.fetch(`/api/data_views/data_view/${id}`, { method: 'DELETE' });
}
