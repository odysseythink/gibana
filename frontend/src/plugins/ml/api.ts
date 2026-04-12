import { http } from '../../services/http';

export interface AnomalyDetector {
  job_id: string;
  description?: string;
  state?: string;
  create_time?: number;
  analysis_config?: Record<string, unknown>;
}

export interface DataFrameAnalyticsJob {
  id: string;
  description?: string;
  state?: string;
  analysis?: Record<string, unknown>;
  create_time?: number;
}

export interface TrainedModel {
  model_id: string;
  model_type?: string;
  description?: string;
  create_time?: number;
}

export async function listAnomalyDetectors(): Promise<AnomalyDetector[]> {
  const res = await http.fetch<{ jobs: AnomalyDetector[] }>('/api/ml/anomaly_detectors');
  return res.jobs ?? [];
}

export async function createAnomalyDetector(id: string, body: Record<string, unknown>): Promise<unknown> {
  return http.fetch(`/api/ml/anomaly_detectors/${id}`, { method: 'PUT', body });
}

export async function openAnomalyDetector(id: string): Promise<unknown> {
  return http.fetch(`/api/ml/anomaly_detectors/${id}/_open`, { method: 'POST' });
}

export async function closeAnomalyDetector(id: string): Promise<unknown> {
  return http.fetch(`/api/ml/anomaly_detectors/${id}/_close`, { method: 'POST' });
}

export async function listDataFrameAnalytics(): Promise<DataFrameAnalyticsJob[]> {
  const res = await http.fetch<{ analytics: DataFrameAnalyticsJob[] }>('/api/ml/data_frame/analytics');
  return res.analytics ?? [];
}

export async function listTrainedModels(): Promise<TrainedModel[]> {
  const res = await http.fetch<{ trained_model_configs: TrainedModel[] }>('/api/ml/trained_models');
  return res.trained_model_configs ?? [];
}
