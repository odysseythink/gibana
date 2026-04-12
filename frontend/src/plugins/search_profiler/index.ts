// frontend/src/plugins/search_profiler/index.ts
import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const SearchProfilerPage = lazy(() => import('./profiler_page'));

export const searchProfilerPlugin: PluginDefinition = {
  id: 'search_profiler',
  title: 'Search Profiler',
  dependencies: [],
  routes: [
    { path: '/app/dev_tools/searchprofiler', component: SearchProfilerPage },
  ],
  navItems: [],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
