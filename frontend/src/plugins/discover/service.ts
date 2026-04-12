import { http } from '../../services/http';
import { ESQuery } from './query';

export interface SearchHit {
  _id: string;
  _index: string;
  _score: number | null;
  _source: Record<string, any>;
}

export interface SearchResponse {
  took: number;
  hits: {
    total: { value: number; relation: string };
    hits: SearchHit[];
  };
  aggregations?: {
    histogram?: {
      buckets: Array<{ key: number; key_as_string: string; doc_count: number }>;
    };
  };
}

export interface FieldCapsResponse {
  indices: string[];
  fields: Record<
    string,
    Record<
      string,
      { type: string; searchable: boolean; aggregatable: boolean; metadata_field?: boolean }
    >
  >;
}

export async function search(index: string, body: ESQuery): Promise<SearchResponse> {
  return http.fetch('/internal/search/es', {
    method: 'POST',
    body: { index, body },
  });
}

export async function fieldCaps(index: string): Promise<FieldCapsResponse> {
  return http.fetch('/internal/search/es/field_caps', {
    method: 'POST',
    body: { index },
  });
}

export interface SavedSearch {
  id?: string;
  title: string;
  description?: string;
  query: string;
  filters: any[];
  columns: string[];
  sort: Array<[string, 'asc' | 'desc']>;
  dataViewId: string;
  timeRange?: { from: string; to: string };
}

export async function saveSearch(ss: SavedSearch): Promise<SavedSearch> {
  const attributes = {
    title: ss.title,
    description: ss.description || '',
    query: ss.query,
    filters: ss.filters,
    columns: ss.columns,
    sort: ss.sort,
    dataViewId: ss.dataViewId,
    timeRange: ss.timeRange,
  };
  if (ss.id) {
    const resp = await http.fetch<{ id: string; attributes: any }>(
      `/api/saved_objects/search/${ss.id}`,
      { method: 'PUT', body: { attributes } }
    );
    return { ...ss, id: resp.id };
  }
  const resp = await http.fetch<{ id: string; attributes: any }>(
    '/api/saved_objects/search',
    { method: 'POST', body: { attributes } }
  );
  return { ...ss, id: resp.id };
}

export async function listSavedSearches(): Promise<SavedSearch[]> {
  const resp = await http.fetch<{
    saved_objects: Array<{ id: string; attributes: any }>;
  }>('/api/saved_objects/_find?type=search&per_page=100');
  return (resp.saved_objects || []).map(so => ({
    id: so.id,
    title: so.attributes.title,
    description: so.attributes.description,
    query: so.attributes.query,
    filters: so.attributes.filters || [],
    columns: so.attributes.columns || [],
    sort: so.attributes.sort || [],
    dataViewId: so.attributes.dataViewId,
    timeRange: so.attributes.timeRange,
  }));
}

export async function getSavedSearch(id: string): Promise<SavedSearch> {
  const resp = await http.fetch<{ id: string; attributes: any }>(
    `/api/saved_objects/search/${id}`
  );
  return {
    id: resp.id,
    title: resp.attributes.title,
    description: resp.attributes.description,
    query: resp.attributes.query,
    filters: resp.attributes.filters || [],
    columns: resp.attributes.columns || [],
    sort: resp.attributes.sort || [],
    dataViewId: resp.attributes.dataViewId,
    timeRange: resp.attributes.timeRange,
  };
}

export async function deleteSavedSearch(id: string): Promise<void> {
  await http.fetch(`/api/saved_objects/search/${id}`, { method: 'DELETE' });
}

export interface FieldInfo {
  name: string;
  type: string;
  searchable: boolean;
  aggregatable: boolean;
}

export function extractFields(caps: FieldCapsResponse): FieldInfo[] {
  const fields: FieldInfo[] = [];
  for (const [name, typeMap] of Object.entries(caps.fields || {})) {
    const typeKeys = Object.keys(typeMap);
    if (typeKeys.length === 0) continue;
    const primary = typeMap[typeKeys[0]];
    if (primary.metadata_field) continue;
    fields.push({
      name,
      type: typeKeys[0],
      searchable: primary.searchable,
      aggregatable: primary.aggregatable,
    });
  }
  return fields.sort((a, b) => a.name.localeCompare(b.name));
}
