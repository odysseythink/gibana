import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const ListsPage = lazy(() => import('./lists_page'));

export const listsPlugin: PluginDefinition = {
  id: 'lists',
  title: 'Value Lists',
  dependencies: [],
  routes: [
    { path: '/app/security/lists', component: ListsPage },
  ],
  navItems: [],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
