import { http } from '../../services/http';
import type { ILMPolicy, ILMPolicyConfig } from './types';

export async function listPolicies(): Promise<ILMPolicy[]> {
  const r = await http.fetch<{ policies: ILMPolicy[] }>('/api/index_lifecycle_management/policies');
  return r.policies || [];
}

export async function putPolicy(name: string, policy: ILMPolicyConfig): Promise<void> {
  await http.fetch(`/api/index_lifecycle_management/policies/${name}`, {
    method: 'PUT',
    body: { policy },
  });
}

export async function deletePolicy(name: string): Promise<void> {
  await http.fetch(`/api/index_lifecycle_management/policies/${name}`, { method: 'DELETE' });
}

export async function getPolicyStatus(name: string): Promise<Record<string, unknown>> {
  return http.fetch<Record<string, unknown>>(`/api/index_lifecycle_management/policies/${name}/status`);
}
