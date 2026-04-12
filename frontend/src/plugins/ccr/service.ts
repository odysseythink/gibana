import { http } from '../../services/http';

export interface FollowerIndex {
  name: string;
  remote_cluster: string;
  leader_index: string;
  status?: string;
}

export interface CreateFollowerRequest {
  name: string;
  remote_cluster: string;
  leader_index: string;
}

export interface AutoFollowPattern {
  name: string;
  remote_cluster: string;
  leader_index_patterns: string[];
  follow_index_pattern?: string;
}

export async function listFollowerIndices(): Promise<FollowerIndex[]> {
  const r = await http.fetch<{ follower_indices: FollowerIndex[] }>(
    '/api/cross_cluster_replication/follower_indices'
  );
  return r.follower_indices || [];
}

export async function createFollowerIndex(req: CreateFollowerRequest): Promise<void> {
  await http.fetch(`/api/cross_cluster_replication/follower_indices/${req.name}`, {
    method: 'PUT',
    body: req,
  });
}

export async function pauseFollowerIndex(name: string): Promise<void> {
  await http.fetch(`/api/cross_cluster_replication/follower_indices/${name}/pause`, {
    method: 'POST',
    body: {},
  });
}

export async function resumeFollowerIndex(name: string): Promise<void> {
  await http.fetch(`/api/cross_cluster_replication/follower_indices/${name}/resume`, {
    method: 'POST',
    body: {},
  });
}

export async function listAutoFollowPatterns(): Promise<AutoFollowPattern[]> {
  const r = await http.fetch<{ auto_follow_patterns: AutoFollowPattern[] }>(
    '/api/cross_cluster_replication/auto_follow_patterns'
  );
  return r.auto_follow_patterns || [];
}

export async function putAutoFollowPattern(name: string, afp: Omit<AutoFollowPattern, 'name'>): Promise<void> {
  await http.fetch(`/api/cross_cluster_replication/auto_follow_patterns/${name}`, {
    method: 'PUT',
    body: afp,
  });
}
