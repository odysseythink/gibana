import { http } from '../../services/http';

export interface RemoteCluster {
  name: string;
  seeds?: string[];
  proxy_address?: string;
  connected?: boolean;
}

export async function listRemoteClusters(): Promise<RemoteCluster[]> {
  const r = await http.fetch<{ remote_clusters: RemoteCluster[] }>('/api/remote_clusters');
  return r.remote_clusters || [];
}

export async function putRemoteCluster(name: string, rc: Omit<RemoteCluster, 'name' | 'connected'>): Promise<void> {
  await http.fetch(`/api/remote_clusters/${name}`, { method: 'PUT', body: rc });
}

export async function deleteRemoteCluster(name: string): Promise<void> {
  await http.fetch(`/api/remote_clusters/${name}`, { method: 'DELETE' });
}
