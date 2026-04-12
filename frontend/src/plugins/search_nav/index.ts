import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const SearchHomepage = lazy(() => import('./search_homepage'));
const GettingStarted = lazy(() => import('./getting_started'));

export const searchNavPlugin: PluginDefinition = {
  id: 'search_nav',
  title: 'Search',
  dependencies: [],
  routes: [
    { path: '/app/search', component: SearchHomepage },
    { path: '/app/search/getting_started', component: GettingStarted },
  ],
  navItems: [
    {
      id: 'search',
      label: 'Search',
      path: '/app/search',
      group: 'analytics',
      icon: 'logoElasticsearch',
      order: 89,
    },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
