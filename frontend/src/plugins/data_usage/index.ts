// frontend/src/plugins/data_usage/index.ts
import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const DataUsagePage = lazy(() => import('./data_usage_page'));

export const dataUsagePlugin: PluginDefinition = {
  id: 'data_usage',
  title: 'Data Usage',
  dependencies: [],
  routes: [
    { path: '/app/management/data/data_usage', component: DataUsagePage },
  ],
  navItems: [
    {
      id: 'data_usage',
      label: 'Data Usage',
      path: '/app/management/data/data_usage',
      group: 'management',
      icon: 'indexManagementApp',
      order: 57,
    },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
