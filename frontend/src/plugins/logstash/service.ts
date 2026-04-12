// frontend/src/plugins/logstash/service.ts
import { http } from '../../services/http';

export async function listPipelines(): Promise<Record<string, any>> {
  return http.fetch('/api/logstash/pipelines');
}

export async function putPipeline(id: string, body: any): Promise<void> {
  await http.fetch(`/api/logstash/pipelines/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body,
  });
}

export async function deletePipeline(id: string): Promise<void> {
  await http.fetch(`/api/logstash/pipelines/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
