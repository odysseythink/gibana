import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const UXPage = lazy(() => import('./ux_page'));

export const uxPlugin: PluginDefinition = {
  id: 'ux',
  title: 'User Experience',
  dependencies: [],
  routes: [
    { path: '/app/ux', component: UXPage },
  ],
  navItems: [
    { id: 'ux', label: 'User Experience', path: '/app/ux', group: 'analytics', icon: 'visAreaStacked', order: 85 },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
