import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const RemoteClustersPage = lazy(() => import('./RemoteClustersPage'));

export const remoteClustersPlugin: PluginDefinition = {
  id: 'remote_clusters',
  title: 'Remote Clusters',
  dependencies: [],
  routes: [
    { path: '/app/management/data/remote_clusters', component: RemoteClustersPage },
  ],
  navItems: [
    {
      id: 'remote_clusters',
      label: 'Remote Clusters',
      path: '/app/management/data/remote_clusters',
      group: 'management',
      icon: 'cluster',
      order: 55,
    },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
