// frontend/src/plugins/monitoring_full/service.ts
import { http } from '../../services/http';

export async function listClusters(): Promise<{ clusters: any[] }> {
  return http.fetch('/api/monitoring/v1/clusters');
}

export async function listESNodes(clusterId: string): Promise<{ nodes: any[] }> {
  return http.fetch(`/api/monitoring/v1/clusters/${clusterId}/elasticsearch/nodes`);
}

export async function listGibanaInstances(clusterId: string): Promise<{ gibana: any[] }> {
  return http.fetch(`/api/monitoring/v1/clusters/${clusterId}/gibana/instances`);
}

export async function listLogstashNodes(clusterId: string): Promise<{ logstash: any[] }> {
  return http.fetch(`/api/monitoring/v1/clusters/${clusterId}/logstash/nodes`);
}
