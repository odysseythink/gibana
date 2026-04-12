// frontend/src/plugins/workplace_ai/index.ts
import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const WorkplaceAIPage = lazy(() => import('./workplace_ai_page'));

export const workplaceAIPlugin: PluginDefinition = {
  id: 'workplace_ai',
  title: 'Workplace AI',
  dependencies: [],
  routes: [
    { path: '/app/workplace_ai', component: WorkplaceAIPage },
  ],
  navItems: [
    {
      id: 'workplace_ai',
      label: 'Workplace AI',
      path: '/app/workplace_ai',
      group: 'analytics',
      icon: 'sparkles',
      order: 85,
    },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
