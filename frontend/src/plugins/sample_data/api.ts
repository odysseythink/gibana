import { http } from '../../services/http';

export interface SampleDataset {
  id: string;
  name: string;
  description: string;
  indexName: string;
  docCount: number;
  installed: boolean;
}

export async function listSampleDatasets(): Promise<SampleDataset[]> {
  return http.fetch<SampleDataset[]>('/api/sample_data');
}

export async function installSampleDataset(id: string): Promise<void> {
  await http.fetch(`/api/sample_data/${id}`, { method: 'POST' });
}

export async function removeSampleDataset(id: string): Promise<void> {
  await http.fetch(`/api/sample_data/${id}`, { method: 'DELETE' });
}
