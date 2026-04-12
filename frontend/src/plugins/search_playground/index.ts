import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const PlaygroundPage = lazy(() => import('./playground_page'));

export const searchPlaygroundPlugin: PluginDefinition = {
  id: 'search_playground',
  title: 'Search Playground',
  dependencies: [],
  routes: [
    { path: '/app/search_playground', component: PlaygroundPage },
  ],
  navItems: [],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
