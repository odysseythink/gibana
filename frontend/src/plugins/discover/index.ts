import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const DiscoverPage = lazy(() => import('./DiscoverPage'));

export const discoverPlugin: PluginDefinition = {
  id: 'discover',
  title: 'Discover',
  dependencies: [],
  routes: [
    { path: '/app/discover', component: DiscoverPage },
  ],
  navItems: [
    { id: 'discover', label: 'Discover', path: '/app/discover', group: 'analytics', icon: 'discoverApp', order: 10 },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
