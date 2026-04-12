import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const QueryRulesPage = lazy(() => import('./query_rules_page'));

export const searchQueryRulesPlugin: PluginDefinition = {
  id: 'search_query_rules',
  title: 'Query Rules',
  dependencies: [],
  routes: [
    { path: '/app/search/query_rules', component: QueryRulesPage },
  ],
  navItems: [],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
