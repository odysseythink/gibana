// frontend/src/plugins/saved_objects_tagging/service.ts
import { http } from '../../services/http';

export interface Tag {
  id: string;
  name: string;
  description: string;
  color: string;
}

export async function listTags(): Promise<Tag[]> {
  const res = await http.fetch<{ saved_objects: Array<{ id: string; attributes: any }> }>(
    '/api/saved_objects/_find?type=tag&per_page=100'
  );
  return (res.saved_objects ?? []).map((so) => ({
    id: so.id,
    name: so.attributes?.name ?? '',
    description: so.attributes?.description ?? '',
    color: so.attributes?.color ?? '#69707D',
  }));
}

export async function createTag(tag: Omit<Tag, 'id'>): Promise<Tag> {
  const res = await http.fetch<{ id: string; attributes: any }>('/api/saved_objects/tag', {
    method: 'POST',
    body: {
      attributes: {
        name: tag.name,
        description: tag.description,
        color: tag.color,
      },
    },
  });
  return { id: res.id, ...res.attributes };
}

export async function deleteTag(id: string): Promise<void> {
  await http.fetch(`/api/saved_objects/tag/${id}`, { method: 'DELETE' });
}
