// frontend/src/plugins/visualize/service.ts
import { http } from '../../services/http';
import { Visualization, ChartType } from './types';
import { BucketConfig, MetricConfig } from '../shared/agg';

interface RawSavedObj {
  id: string;
  attributes: {
    title: string;
    description?: string;
    type: ChartType;
    dataViewId: string;
    query?: string;
    bucket?: BucketConfig;
    metric: MetricConfig;
  };
}

function toVis(obj: RawSavedObj): Visualization {
  return {
    id: obj.id,
    title: obj.attributes.title,
    description: obj.attributes.description,
    type: obj.attributes.type,
    dataViewId: obj.attributes.dataViewId,
    query: obj.attributes.query,
    bucket: obj.attributes.bucket,
    metric: obj.attributes.metric,
  };
}

export async function listVisualizations(): Promise<Visualization[]> {
  const r = await http.fetch<{ saved_objects: RawSavedObj[] }>('/api/saved_objects/_find?type=visualization&per_page=200');
  return (r.saved_objects || []).map(toVis);
}

export async function getVisualization(id: string): Promise<Visualization> {
  const r = await http.fetch<RawSavedObj>(`/api/saved_objects/visualization/${id}`);
  return toVis(r);
}

export async function saveVisualization(vis: Visualization): Promise<Visualization> {
  const attributes = {
    title: vis.title,
    description: vis.description || '',
    type: vis.type,
    dataViewId: vis.dataViewId,
    query: vis.query || '',
    bucket: vis.bucket,
    metric: vis.metric,
  };
  if (vis.id) {
    const r = await http.fetch<RawSavedObj>(`/api/saved_objects/visualization/${vis.id}`, {
      method: 'PUT',
      body: { attributes },
    });
    return toVis(r);
  }
  const r = await http.fetch<RawSavedObj>('/api/saved_objects/visualization', {
    method: 'POST',
    body: { attributes },
  });
  return toVis(r);
}

export async function deleteVisualization(id: string): Promise<void> {
  await http.fetch(`/api/saved_objects/visualization/${id}`, { method: 'DELETE' });
}
