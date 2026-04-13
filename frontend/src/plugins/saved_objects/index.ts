import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const SavedObjectsPage = lazy(() => import('./SavedObjectsPage'));

export const savedObjectsPlugin: PluginDefinition = {
  id: 'saved_objects',
  title: 'Saved Objects',
  dependencies: [],
  routes: [
    { path: '/app/management/gibana/objects', component: SavedObjectsPage },
  ],
  navItems: [
    { id: 'saved_objects', label: 'Saved Objects', path: '/app/management/gibana/objects', group: 'management', icon: 'save', order: 30 },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
