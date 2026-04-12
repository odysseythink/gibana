import { http } from '../../services/http';

export interface Pipeline {
  name: string;
  description?: string;
  processors: Array<Record<string, any>>;
  on_failure?: Array<Record<string, any>>;
}

export interface SimulateDoc {
  _index?: string;
  _id?: string;
  _source: Record<string, any>;
}

export interface SimulateRequest {
  pipeline?: Omit<Pipeline, 'name'>;
  docs: SimulateDoc[];
}

export async function listPipelines(): Promise<Pipeline[]> {
  const r = await http.fetch<{ pipelines: Pipeline[] }>('/api/ingest_pipelines');
  return r.pipelines || [];
}

export async function putPipeline(name: string, pipeline: Omit<Pipeline, 'name'>): Promise<void> {
  await http.fetch(`/api/ingest_pipelines/${name}`, { method: 'PUT', body: pipeline });
}

export async function deletePipeline(name: string): Promise<void> {
  await http.fetch(`/api/ingest_pipelines/${name}`, { method: 'DELETE' });
}

export async function simulatePipeline(req: SimulateRequest): Promise<Record<string, any>> {
  return http.fetch('/api/ingest_pipelines/_simulate', { method: 'POST', body: req });
}
