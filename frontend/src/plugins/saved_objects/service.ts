import { http } from '../../services/http';

export interface SavedObject {
  id: string;
  type: string;
  attributes: Record<string, any>;
  references?: any[];
  updated_at: string;
}

export interface FindResponse {
  saved_objects: SavedObject[];
  total: number;
  page: number;
  per_page: number;
}

export async function findObjects(type?: string, search?: string, page = 1, perPage = 50): Promise<FindResponse> {
  const params = new URLSearchParams();
  if (type) params.set('type', type);
  if (search) params.set('search', search);
  params.set('page', String(page));
  params.set('per_page', String(perPage));
  return http.fetch<FindResponse>(`/api/saved_objects/_find?${params}`);
}

export async function deleteObject(type: string, id: string): Promise<void> {
  await http.fetch(`/api/saved_objects/${type}/${id}`, { method: 'DELETE' });
}

export async function importNdjson(file: File): Promise<any> {
  const text = await file.text();
  const res = await window.fetch('/api/saved_objects/_import', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/x-ndjson',
      'kbn-xsrf': 'true',
      'kbn-space': localStorage.getItem('gibana-current-space') || 'default',
    },
    body: text,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function exportByType(type: string): Promise<string> {
  const res = await window.fetch('/api/saved_objects/_export', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'kbn-xsrf': 'true',
      'kbn-space': localStorage.getItem('gibana-current-space') || 'default',
    },
    body: JSON.stringify({ type }),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.text();
}
