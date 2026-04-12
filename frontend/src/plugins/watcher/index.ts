// frontend/src/plugins/watcher/index.ts
import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const WatcherPage = lazy(() => import('./WatcherPage'));

export const watcherPlugin: PluginDefinition = {
  id: 'watcher',
  title: 'Watcher',
  dependencies: [],
  routes: [
    { path: '/app/management/insightsAndAlerting/watcher', component: WatcherPage },
  ],
  navItems: [],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
