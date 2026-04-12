// frontend/src/plugins/actions/index.ts
import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const ConnectorsPage = lazy(() => import('./ConnectorsPage'));

export const actionsPlugin: PluginDefinition = {
  id: 'actions',
  title: 'Connectors',
  dependencies: [],
  routes: [
    { path: '/app/management/insightsAndAlerting/triggersActionsConnectors', component: ConnectorsPage },
  ],
  navItems: [],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
