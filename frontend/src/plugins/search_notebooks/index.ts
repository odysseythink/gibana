import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const NotebooksPage = lazy(() => import('./notebooks_page'));

export const searchNotebooksPlugin: PluginDefinition = {
  id: 'search_notebooks',
  title: 'Search Notebooks',
  dependencies: [],
  routes: [
    { path: '/app/search/notebooks', component: NotebooksPage },
  ],
  navItems: [],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
