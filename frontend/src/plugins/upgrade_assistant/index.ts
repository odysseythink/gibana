// frontend/src/plugins/upgrade_assistant/index.ts
import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const UpgradePage = lazy(() => import('./upgrade_page'));

export const upgradeAssistantPlugin: PluginDefinition = {
  id: 'upgrade_assistant',
  title: 'Upgrade Assistant',
  dependencies: [],
  routes: [
    { path: '/app/management/stack/upgrade_assistant', component: UpgradePage },
  ],
  navItems: [
    {
      id: 'upgrade_assistant',
      label: 'Upgrade Assistant',
      path: '/app/management/stack/upgrade_assistant',
      group: 'management',
      icon: 'upgradeAssistantApp',
      order: 95,
    },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
