import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const DevToolsPage = lazy(() => import('./DevToolsPage'));

export const devToolsPlugin: PluginDefinition = {
  id: 'dev_tools',
  title: 'Dev Tools',
  dependencies: [],
  routes: [
    { path: '/app/dev_tools', component: DevToolsPage },
  ],
  navItems: [
    { id: 'dev_tools', label: 'Dev Tools', path: '/app/dev_tools', group: 'analytics', icon: 'devToolsApp', order: 40 },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
