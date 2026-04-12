import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const HostsInventoryPage = lazy(() => import('./hosts_inventory'));
const HostDetailPage = lazy(() => import('./host_detail'));
const ContainersViewPage = lazy(() => import('./containers_view'));

export const infraPlugin: PluginDefinition = {
  id: 'infra',
  title: 'Infrastructure',
  dependencies: [],
  routes: [
    { path: '/app/metrics', component: HostsInventoryPage },
    { path: '/app/metrics/hosts/:id', component: HostDetailPage },
    { path: '/app/metrics/containers', component: ContainersViewPage },
  ],
  navItems: [
    { id: 'infra', label: 'Infrastructure', path: '/app/metrics', group: 'analytics', icon: 'monitoringApp', order: 81 },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
