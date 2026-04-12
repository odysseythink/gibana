import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const VisualizeListPage = lazy(() => import('./VisualizeListPage'));
const VisBuilderPage = lazy(() => import('./VisBuilderPage'));

export const visualizePlugin: PluginDefinition = {
  id: 'visualize',
  title: 'Visualize Library',
  dependencies: [],
  routes: [
    { path: '/app/visualize', component: VisualizeListPage },
    { path: '/app/visualize/edit/:id', component: VisBuilderPage },
  ],
  navItems: [
    { id: 'visualize', label: 'Visualize Library', path: '/app/visualize', group: 'analytics', icon: 'visualizeApp', order: 30 },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
