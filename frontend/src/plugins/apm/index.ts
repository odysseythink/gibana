import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const ServiceInventoryPage = lazy(() => import('./service_inventory'));
const ServiceDetailPage = lazy(() => import('./service_detail'));
const TraceDetailPage = lazy(() => import('./trace_detail'));

export const apmPlugin: PluginDefinition = {
  id: 'apm',
  title: 'APM',
  dependencies: [],
  routes: [
    { path: '/app/apm', component: ServiceInventoryPage },
    { path: '/app/apm/services/:name', component: ServiceDetailPage },
    { path: '/app/apm/traces/:traceId', component: TraceDetailPage },
  ],
  navItems: [
    { id: 'apm', label: 'APM', path: '/app/apm', group: 'analytics', icon: 'apmApp', order: 80 },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
