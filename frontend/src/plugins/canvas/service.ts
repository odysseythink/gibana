import { http } from '../../services/http';
import { Workpad } from './types';

interface RawSavedObj {
  id: string;
  attributes: {
    name: string;
    width: number;
    height: number;
    pages: Workpad['pages'];
    css?: string;
    colors?: string[];
  };
}

function toWorkpad(obj: RawSavedObj): Workpad {
  return {
    id: obj.id,
    name: obj.attributes.name,
    width: obj.attributes.width ?? 1080,
    height: obj.attributes.height ?? 720,
    pages: obj.attributes.pages ?? [],
    css: obj.attributes.css,
    colors: obj.attributes.colors,
  };
}

export async function listWorkpads(): Promise<Workpad[]> {
  const r = await http.fetch<{ saved_objects: RawSavedObj[] }>(
    '/api/saved_objects/_find?type=canvas-workpad&per_page=200'
  );
  return (r.saved_objects || []).map(toWorkpad);
}

export async function getWorkpad(id: string): Promise<Workpad> {
  const r = await http.fetch<RawSavedObj>(`/api/saved_objects/canvas-workpad/${id}`);
  return toWorkpad(r);
}

export async function saveWorkpad(workpad: Workpad): Promise<void> {
  const attributes = {
    name: workpad.name,
    width: workpad.width,
    height: workpad.height,
    pages: workpad.pages,
    css: workpad.css,
    colors: workpad.colors,
  };

  if (workpad.id) {
    await http.fetch(`/api/saved_objects/canvas-workpad/${workpad.id}`, {
      method: 'PUT',
      body: { attributes },
    });
  } else {
    await http.fetch('/api/saved_objects/canvas-workpad', {
      method: 'POST',
      body: { attributes },
    });
  }
}

export async function deleteWorkpad(id: string): Promise<void> {
  await http.fetch(`/api/saved_objects/canvas-workpad/${id}`, { method: 'DELETE' });
}
