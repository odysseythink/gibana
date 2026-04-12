import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const PolicyList = lazy(() => import('./policy_list'));

export const ilmPlugin: PluginDefinition = {
  id: 'ilm',
  title: 'Index Lifecycle Management',
  dependencies: [],
  routes: [
    { path: '/app/management/data/index_lifecycle_management', component: PolicyList },
  ],
  navItems: [
    {
      id: 'ilm',
      label: 'Index Lifecycle Policies',
      path: '/app/management/data/index_lifecycle_management',
      group: 'management',
      icon: 'indexSettings',
      order: 25,
    },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
