import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const OverviewPage = lazy(() => import('./overview_page'));
const AlertsPage = lazy(() => import('./alerts_page'));

export const observabilityPlugin: PluginDefinition = {
  id: 'observability',
  title: 'Observability',
  dependencies: [],
  routes: [
    { path: '/app/observability', component: OverviewPage },
    { path: '/app/observability/alerts', component: AlertsPage },
  ],
  navItems: [
    { id: 'observability', label: 'Observability', path: '/app/observability', group: 'analytics', icon: 'logoObservability', order: 75 },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
