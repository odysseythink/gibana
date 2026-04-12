import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const LogsExplorerPage = lazy(() => import('./LogsExplorerPage'));

export const logsPlugin: PluginDefinition = {
  id: 'logs',
  title: 'Logs',
  dependencies: [],
  routes: [
    { path: '/app/observability/logs', component: LogsExplorerPage },
  ],
  navItems: [
    { id: 'logs', label: 'Logs', path: '/app/observability/logs', group: 'analytics', icon: 'logsApp', order: 50 },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
