import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const MonitorsPage = lazy(() => import('./monitors_page'));
const MonitorEditorPage = lazy(() => import('./monitor_editor'));
const MonitorDetailPage = lazy(() => import('./monitor_detail'));

export const syntheticsPlugin: PluginDefinition = {
  id: 'synthetics',
  title: 'Synthetics',
  dependencies: [],
  routes: [
    { path: '/app/synthetics', component: MonitorsPage },
    { path: '/app/synthetics/create', component: MonitorEditorPage },
    { path: '/app/synthetics/:id/edit', component: MonitorEditorPage },
    { path: '/app/synthetics/:id', component: MonitorDetailPage },
  ],
  navItems: [
    { id: 'synthetics', label: 'Synthetics', path: '/app/synthetics', group: 'analytics', icon: 'uptimeApp', order: 84 },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
