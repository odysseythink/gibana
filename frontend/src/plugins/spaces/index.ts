import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const SpacesPage = lazy(() => import('./SpacesPage'));

export const spacesPlugin: PluginDefinition = {
  id: 'spaces',
  title: 'Spaces',
  dependencies: [],
  routes: [
    { path: '/app/management/gibana/spaces', component: SpacesPage },
  ],
  navItems: [
    { id: 'spaces', label: 'Spaces', path: '/app/management/gibana/spaces', group: 'management', icon: 'spacesApp', order: 40 },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
