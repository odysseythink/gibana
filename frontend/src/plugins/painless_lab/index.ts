// frontend/src/plugins/painless_lab/index.ts
import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const PainlessLabPage = lazy(() => import('./painless_page'));

export const painlessLabPlugin: PluginDefinition = {
  id: 'painless_lab',
  title: 'Painless Lab',
  dependencies: [],
  routes: [
    { path: '/app/dev_tools/painlesslab', component: PainlessLabPage },
  ],
  navItems: [],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
