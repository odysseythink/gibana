import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const HomePage = lazy(() => import('./HomePage'));

export const homePlugin: PluginDefinition = {
  id: 'home',
  title: 'Home',
  dependencies: [],
  routes: [
    { path: '/app/home', component: HomePage },
  ],
  navItems: [
    { id: 'home', label: 'Home', path: '/app/home', group: 'analytics', icon: 'home', order: 0 },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
