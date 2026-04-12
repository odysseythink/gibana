import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const RulesListPage = lazy(() => import('./RulesListPage'));
const RuleEditorPage = lazy(() => import('./RuleEditorPage'));

export const alertsPlugin: PluginDefinition = {
  id: 'alerts',
  title: 'Alerts',
  dependencies: [],
  routes: [
    { path: '/app/alerts', component: RulesListPage },
    { path: '/app/alerts/edit/:id', component: RuleEditorPage },
  ],
  navItems: [
    { id: 'alerts', label: 'Alerts', path: '/app/alerts', group: 'management', icon: 'bell', order: 90 },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
