import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const OverviewPage = lazy(() => import('./overview_page'));

export const enterpriseSearchPlugin: PluginDefinition = {
  id: 'enterprise_search',
  title: 'Enterprise Search',
  dependencies: [],
  routes: [
    { path: '/app/enterprise_search', component: OverviewPage },
  ],
  navItems: [
    {
      id: 'enterprise_search',
      label: 'Enterprise Search',
      path: '/app/enterprise_search',
      group: 'analytics',
      icon: 'logoEnterpriseSearch',
      order: 90,
    },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
