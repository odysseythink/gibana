// frontend/src/plugins/cases/service.ts
import { http } from '../../services/http';

export type CaseStatus = 'open' | 'in-progress' | 'closed';
export type Severity = 'low' | 'medium' | 'high' | 'critical';

export interface Case {
  id: string;
  title: string;
  description?: string;
  status: CaseStatus;
  severity: Severity;
  tags?: string[];
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
  closedAt?: string;
}

export interface Comment {
  id: string;
  caseId: string;
  body: string;
  author?: string;
  createdAt: string;
}

export async function listCases(): Promise<Case[]> {
  const r = await http.fetch<{ cases: Case[] }>('/api/cases');
  return r.cases || [];
}

export async function getCase(id: string): Promise<Case> {
  return http.fetch<Case>(`/api/cases/${id}`);
}

export async function createCase(c: Partial<Case>): Promise<Case> {
  return http.fetch<Case>('/api/cases', { method: 'POST', body: c });
}

export async function updateCase(id: string, c: Partial<Case>): Promise<Case> {
  return http.fetch<Case>(`/api/cases/${id}`, { method: 'PUT', body: c });
}

export async function deleteCase(id: string): Promise<void> {
  await http.fetch(`/api/cases/${id}`, { method: 'DELETE' });
}

export async function listComments(caseId: string): Promise<Comment[]> {
  const r = await http.fetch<{ comments: Comment[] }>(`/api/cases/${caseId}/comments`);
  return r.comments || [];
}

export async function addComment(caseId: string, body: string): Promise<Comment> {
  return http.fetch<Comment>(`/api/cases/${caseId}/comments`, {
    method: 'POST',
    body: { body },
  });
}

export async function deleteComment(commentId: string): Promise<void> {
  await http.fetch(`/api/cases/comments/${commentId}`, { method: 'DELETE' });
}
