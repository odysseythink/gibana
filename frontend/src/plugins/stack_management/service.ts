// frontend/src/plugins/stack_management/service.ts
import { http } from '../../services/http';

// Users

export interface User {
  username: string;
  roles: string[];
  full_name?: string;
  email?: string;
  enabled: boolean;
}

export interface CreateUserRequest {
  username: string;
  password?: string;
  roles: string[];
  full_name?: string;
  email?: string;
}

export async function listUsers(): Promise<User[]> {
  const r = await http.fetch<{ users: User[] }>('/api/security/users');
  return r.users || [];
}

export async function putUser(user: CreateUserRequest): Promise<void> {
  await http.fetch(`/api/security/users/${user.username}`, {
    method: 'PUT',
    body: user,
  });
}

export async function deleteUser(username: string): Promise<void> {
  await http.fetch(`/api/security/users/${username}`, { method: 'DELETE' });
}

// Roles

export interface Role {
  name: string;
  cluster?: string[];
  indices?: any[];
}

export async function listRoles(): Promise<Role[]> {
  const r = await http.fetch<{ roles: Role[] }>('/api/security/roles');
  return r.roles || [];
}

// Monitoring

export interface ClusterHealth {
  cluster_name: string;
  status: string;
  number_of_nodes: number;
  number_of_data_nodes: number;
  active_primary_shards: number;
  active_shards: number;
  unassigned_shards: number;
}

export interface Node {
  ip: string;
  name: string;
  master: string;
  roles: string;
}

export async function getClusterHealth(): Promise<ClusterHealth> {
  return http.fetch<ClusterHealth>('/api/monitoring/cluster_health');
}

export async function listNodes(): Promise<Node[]> {
  const r = await http.fetch<{ nodes: Node[] }>('/api/monitoring/nodes');
  return r.nodes || [];
}

// Advanced Settings (stored as `config` saved object with a fixed ID per space)

export interface AdvancedSettings {
  theme: 'light' | 'dark';
  timezone: string;
  dateFormat: string;
  discoverDefaultRowsPerPage: number;
  dashboardDefaultRefreshInterval: string;
}

const DEFAULT_SETTINGS: AdvancedSettings = {
  theme: 'light',
  timezone: 'Browser',
  dateFormat: 'YYYY-MM-DD HH:mm:ss',
  discoverDefaultRowsPerPage: 100,
  dashboardDefaultRefreshInterval: 'off',
};

const SETTINGS_ID = 'advanced-settings';

export async function getAdvancedSettings(): Promise<AdvancedSettings> {
  try {
    const r = await http.fetch<{ attributes: AdvancedSettings }>(
      `/api/saved_objects/config/${SETTINGS_ID}`
    );
    return { ...DEFAULT_SETTINGS, ...r.attributes };
  } catch (err: any) {
    // Return defaults if not found (first-time user)
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveAdvancedSettings(settings: AdvancedSettings): Promise<void> {
  // Try update first; if 404, create
  try {
    await http.fetch(`/api/saved_objects/config/${SETTINGS_ID}`, {
      method: 'PUT',
      body: { attributes: settings },
    });
  } catch (err) {
    // Create if update failed (first save)
    await http.fetch('/api/saved_objects/config', {
      method: 'POST',
      body: { id: SETTINGS_ID, attributes: settings },
    });
  }
}
