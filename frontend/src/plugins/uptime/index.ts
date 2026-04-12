import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const MonitorsListPage = lazy(() => import('./MonitorsListPage'));
const MonitorEditorPage = lazy(() => import('./MonitorEditorPage'));
const MonitorDetailPage = lazy(() => import('./MonitorDetailPage'));

export const uptimePlugin: PluginDefinition = {
  id: 'uptime',
  title: 'Uptime',
  dependencies: [],
  routes: [
    { path: '/app/observability/uptime', component: MonitorsListPage },
    { path: '/app/observability/uptime/edit/:id', component: MonitorEditorPage },
    { path: '/app/observability/uptime/:id', component: MonitorDetailPage },
  ],
  navItems: [
    { id: 'uptime', label: 'Uptime', path: '/app/observability/uptime', group: 'analytics', icon: 'uptimeApp', order: 60 },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
