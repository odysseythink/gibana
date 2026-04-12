import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const SLOListPage = lazy(() => import('./slo_list'));
const SLOEditorPage = lazy(() => import('./slo_editor'));

export const sloPlugin: PluginDefinition = {
  id: 'slo',
  title: 'SLOs',
  dependencies: [],
  routes: [
    { path: '/app/observability/slos', component: SLOListPage },
    { path: '/app/observability/slos/create', component: SLOEditorPage },
    { path: '/app/observability/slos/:id/edit', component: SLOEditorPage },
  ],
  navItems: [
    { id: 'slo', label: 'SLOs', path: '/app/observability/slos', group: 'analytics', icon: 'visGoal', order: 82 },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
