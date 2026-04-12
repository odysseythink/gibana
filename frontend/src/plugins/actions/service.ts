// frontend/src/plugins/actions/service.ts
import { http } from '../../services/http';
import type { ActionType, Connector, ExecuteResult } from './types';
export type { ActionType, Connector, ExecuteResult } from './types';

export async function listActionTypes(): Promise<ActionType[]> {
  const r = await http.fetch<{ data: ActionType[] }>('/api/actions/connector_types');
  return r.data || [];
}

export async function listConnectors(): Promise<Connector[]> {
  return http.fetch<Connector[]>('/api/actions/connectors');
}

export async function getConnector(id: string): Promise<Connector> {
  return http.fetch<Connector>(`/api/actions/connectors/${id}`);
}

export async function createConnector(connector: Partial<Connector> & { secrets?: Record<string, unknown> }): Promise<Connector> {
  return http.fetch<Connector>('/api/actions/connectors', { method: 'POST', body: connector });
}

export async function updateConnector(id: string, connector: Partial<Connector>): Promise<Connector> {
  return http.fetch<Connector>(`/api/actions/connectors/${id}`, { method: 'PUT', body: connector });
}

export async function deleteConnector(id: string): Promise<void> {
  await http.fetch(`/api/actions/connectors/${id}`, { method: 'DELETE' });
}

export async function executeConnector(id: string, params: Record<string, unknown>): Promise<ExecuteResult> {
  return http.fetch<ExecuteResult>(`/api/actions/connectors/${id}/_execute`, { method: 'POST', body: params });
}
