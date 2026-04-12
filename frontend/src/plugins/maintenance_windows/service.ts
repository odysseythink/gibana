// frontend/src/plugins/maintenance_windows/service.ts
import { http } from '../../services/http';
import type { MaintenanceWindow } from './types';

const BASE = '/api/maintenance_windows';

export async function listMaintenanceWindows(): Promise<MaintenanceWindow[]> {
  const r = await http.fetch<{ windows: MaintenanceWindow[] }>(BASE);
  return r.windows || [];
}

export async function getMaintenanceWindow(id: string): Promise<MaintenanceWindow> {
  return http.fetch<MaintenanceWindow>(`${BASE}/${id}`);
}

export async function createMaintenanceWindow(w: Partial<MaintenanceWindow>): Promise<MaintenanceWindow> {
  return http.fetch<MaintenanceWindow>(BASE, { method: 'POST', body: w });
}

export async function updateMaintenanceWindow(id: string, w: Partial<MaintenanceWindow>): Promise<MaintenanceWindow> {
  return http.fetch<MaintenanceWindow>(`${BASE}/${id}`, { method: 'PUT', body: w });
}

export async function deleteMaintenanceWindow(id: string): Promise<void> {
  await http.fetch(`${BASE}/${id}`, { method: 'DELETE' });
}
