import { http } from '../../services/http';

export interface IndexSummary {
  name: string;
  health: string;
  status: string;
  docs_count: number;
  docs_deleted: number;
}

export interface IndexDetail {
  name: string;
  settings: Record<string, any>;
  mappings: Record<string, any>;
  aliases: Record<string, any>;
}

export interface CreateIndexRequest {
  name: string;
  settings?: Record<string, any>;
  mappings?: Record<string, any>;
}

export interface Template {
  name: string;
  index_patterns: string[];
  order?: number;
  settings?: Record<string, any>;
  mappings?: Record<string, any>;
}

export async function listIndices(): Promise<IndexSummary[]> {
  const r = await http.fetch<{ indices: IndexSummary[] }>('/api/index_management/indices');
  return r.indices || [];
}

export async function getIndex(name: string): Promise<IndexDetail> {
  return http.fetch<IndexDetail>(`/api/index_management/indices/${name}`);
}

export async function createIndex(req: CreateIndexRequest): Promise<void> {
  await http.fetch('/api/index_management/indices', { method: 'POST', body: req });
}

export async function deleteIndex(name: string): Promise<void> {
  await http.fetch(`/api/index_management/indices/${name}`, { method: 'DELETE' });
}

export async function listTemplates(): Promise<Template[]> {
  const r = await http.fetch<{ templates: Template[] }>('/api/index_management/templates');
  return r.templates || [];
}

export async function putTemplate(tpl: Template): Promise<void> {
  await http.fetch(`/api/index_management/templates/${tpl.name}`, {
    method: 'PUT',
    body: tpl,
  });
}

export async function deleteTemplate(name: string): Promise<void> {
  await http.fetch(`/api/index_management/templates/${name}`, { method: 'DELETE' });
}
