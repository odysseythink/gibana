import { http } from '../../services/http';

export interface FleetAgent {
  id: string;
  status: string;
  policy_id?: string;
  version?: string;
  last_checkin?: string;
  enrolled_at?: string;
  local_metadata?: Record<string, unknown>;
}

export interface AgentPolicy {
  id: string;
  name: string;
  namespace?: string;
  description?: string;
  is_default?: boolean;
  agent_count?: number;
  updated_at?: string;
}

export interface EnrollmentKey {
  id: string;
  name?: string;
  active: boolean;
  api_key?: string;
  api_key_id?: string;
  policy_id?: string;
  created_at?: string;
}

export async function listAgents(): Promise<FleetAgent[]> {
  const res = await http.fetch<{ items: FleetAgent[] }>('/api/fleet/agents');
  return res.items ?? [];
}

export async function listAgentPolicies(): Promise<AgentPolicy[]> {
  const res = await http.fetch<{ items: AgentPolicy[] }>('/api/fleet/agent_policies');
  return res.items ?? [];
}

export async function createAgentPolicy(policy: Partial<AgentPolicy>): Promise<AgentPolicy> {
  const res = await http.fetch<{ item: AgentPolicy }>('/api/fleet/agent_policies', {
    method: 'POST',
    body: policy,
  });
  return res.item;
}

export async function listEnrollmentKeys(): Promise<EnrollmentKey[]> {
  const res = await http.fetch<{ items: EnrollmentKey[] }>('/api/fleet/enrollment_api_keys');
  return res.items ?? [];
}

export async function createEnrollmentKey(key: Partial<EnrollmentKey>): Promise<EnrollmentKey> {
  const res = await http.fetch<{ item: EnrollmentKey }>('/api/fleet/enrollment_api_keys', {
    method: 'POST',
    body: key,
  });
  return res.item;
}
