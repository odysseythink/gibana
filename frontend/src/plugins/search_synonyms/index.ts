import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const SynonymsPage = lazy(() => import('./synonyms_page'));

export const searchSynonymsPlugin: PluginDefinition = {
  id: 'search_synonyms',
  title: 'Synonyms',
  dependencies: [],
  routes: [
    { path: '/app/search/synonyms', component: SynonymsPage },
  ],
  navItems: [],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
