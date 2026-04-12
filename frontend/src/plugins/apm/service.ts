import { http } from '../../services/http';

export interface APMService {
  name: string;
  language?: string;
  version?: string;
  environment?: string;
  avgLatencyMs: number;
  throughputRpm: number;
  errorRate: number;
}

export interface Transaction {
  id: string;
  traceId: string;
  name: string;
  type: string;
  durationMs: number;
  result?: string;
  timestamp: string;
}

export interface ErrorEvent {
  id: string;
  traceId?: string;
  message: string;
  type?: string;
  culprit?: string;
  timestamp: string;
}

export interface Span {
  id: string;
  traceId: string;
  parentId?: string;
  name: string;
  type: string;
  subtype?: string;
  durationMs: number;
  startMs: number;
  serviceName?: string;
}

export interface Trace {
  id: string;
  spans: Span[];
}

export async function listServices(): Promise<APMService[]> {
  const res = await http.fetch<{ services: APMService[] }>('/api/apm/services');
  return res.services ?? [];
}

export async function listTransactions(serviceName: string): Promise<Transaction[]> {
  const res = await http.fetch<{ transactions: Transaction[] }>(
    `/api/apm/services/${encodeURIComponent(serviceName)}/transactions`
  );
  return res.transactions ?? [];
}

export async function listErrors(serviceName: string): Promise<ErrorEvent[]> {
  const res = await http.fetch<{ errors: ErrorEvent[] }>(
    `/api/apm/services/${encodeURIComponent(serviceName)}/errors`
  );
  return res.errors ?? [];
}

export async function getTrace(traceId: string): Promise<Trace> {
  return http.fetch<Trace>(`/api/apm/traces/${encodeURIComponent(traceId)}`);
}
