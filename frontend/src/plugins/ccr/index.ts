import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const CCRPage = lazy(() => import('./CCRPage'));

export const ccrPlugin: PluginDefinition = {
  id: 'cross_cluster_replication',
  title: 'Cross-Cluster Replication',
  dependencies: [],
  routes: [
    { path: '/app/management/data/cross_cluster_replication', component: CCRPage },
  ],
  navItems: [
    {
      id: 'cross_cluster_replication',
      label: 'Cross-Cluster Replication',
      path: '/app/management/data/cross_cluster_replication',
      group: 'management',
      icon: 'cluster',
      order: 50,
    },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
