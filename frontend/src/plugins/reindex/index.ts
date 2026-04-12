import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const ReindexPage = lazy(() => import('./ReindexPage'));

export const reindexPlugin: PluginDefinition = {
  id: 'reindex',
  title: 'Reindex',
  dependencies: [],
  routes: [
    { path: '/app/management/data/reindex', component: ReindexPage },
  ],
  navItems: [
    {
      id: 'reindex',
      label: 'Reindex',
      path: '/app/management/data/reindex',
      group: 'management',
      icon: 'indexSettings',
      order: 25,
    },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
