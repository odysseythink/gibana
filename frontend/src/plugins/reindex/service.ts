import { http } from '../../services/http';

export interface ReindexRequest {
  source_index: string;
  dest_index: string;
  query?: Record<string, any>;
}

export interface ReindexResponse {
  total: number;
  created: number;
  updated: number;
  deleted: number;
  batches: number;
  failures?: any[];
}

export async function reindex(req: ReindexRequest): Promise<ReindexResponse> {
  return http.fetch<ReindexResponse>('/api/reindex', { method: 'POST', body: req });
}
