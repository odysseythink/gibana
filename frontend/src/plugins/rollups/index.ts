import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const RollupList = lazy(() => import('./rollup_list'));

export const rollupsPlugin: PluginDefinition = {
  id: 'rollups',
  title: 'Rollup Jobs',
  dependencies: [],
  routes: [
    { path: '/app/management/data/rollup_jobs', component: RollupList },
  ],
  navItems: [
    {
      id: 'rollups',
      label: 'Rollup Jobs',
      path: '/app/management/data/rollup_jobs',
      group: 'management',
      icon: 'visualizeApp',
      order: 35,
    },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
