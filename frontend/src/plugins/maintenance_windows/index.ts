// frontend/src/plugins/maintenance_windows/index.ts
import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const MaintenanceWindowsPage = lazy(() => import('./maintenance_windows_page'));

export const maintenanceWindowsPlugin: PluginDefinition = {
  id: 'maintenance_windows',
  title: 'Maintenance Windows',
  dependencies: [],
  routes: [
    { path: '/app/management/insightsAndAlerting/maintenanceWindows', component: MaintenanceWindowsPage },
  ],
  navItems: [],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
