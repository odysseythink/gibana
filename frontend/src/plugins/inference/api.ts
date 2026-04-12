import { http } from '../../services/http';

export interface InferenceEndpoint {
  inference_id: string;
  task_type?: string;
  service?: string;
  service_settings?: Record<string, unknown>;
}

export async function listInferenceEndpoints(): Promise<InferenceEndpoint[]> {
  const res = await http.fetch<{ endpoints: InferenceEndpoint[] }>('/api/inference/endpoints');
  return res.endpoints ?? [];
}

export async function createInferenceEndpoint(
  taskType: string,
  id: string,
  body: Record<string, unknown>
): Promise<unknown> {
  return http.fetch(`/api/inference/endpoints/${taskType}/${id}`, { method: 'PUT', body });
}
