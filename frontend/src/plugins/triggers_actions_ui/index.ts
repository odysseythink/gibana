// frontend/src/plugins/triggers_actions_ui/index.ts
import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const TriggersActionsPage = lazy(() => import('./TriggersActionsPage'));

export const triggersActionsUiPlugin: PluginDefinition = {
  id: 'triggers_actions_ui',
  title: 'Rules and Connectors',
  dependencies: [],
  routes: [
    { path: '/app/management/insightsAndAlerting/triggersActions', component: TriggersActionsPage },
  ],
  navItems: [
    {
      id: 'triggersActions',
      label: 'Rules and Connectors',
      path: '/app/management/insightsAndAlerting/triggersActions',
      group: 'management',
      icon: 'bell',
      order: 91,
    },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
