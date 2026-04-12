// frontend/src/plugins/reporting/service.ts
import { http } from '../../services/http';

export interface ReportJob {
  id: string;
  title: string;
  type: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  created_at: string;
  updated_at: string;
  object_id?: string;
  error_msg?: string;
}

export async function generateReport(title: string, type: string, objectId?: string): Promise<ReportJob> {
  const data = await http.fetch<{ job: ReportJob }>('/api/reporting/generate', {
    method: 'POST',
    body: { title, type, object_id: objectId },
  });
  return data.job;
}

export async function listJobs(): Promise<ReportJob[]> {
  const data = await http.fetch<{ jobs: ReportJob[] }>('/api/reporting/jobs');
  return data.jobs ?? [];
}

export function downloadUrl(id: string): string {
  return `/api/reporting/jobs/${id}/download`;
}
