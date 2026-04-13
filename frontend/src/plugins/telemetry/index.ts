// frontend/src/plugins/telemetry/index.ts
import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const TelemetrySettingsPage = lazy(() => import('./telemetry_settings'));

export const telemetryPlugin: PluginDefinition = {
  id: 'telemetry',
  title: 'Usage Collection',
  dependencies: [],
  routes: [
    { path: '/app/management/gibana/telemetry', component: TelemetrySettingsPage },
  ],
  navItems: [
    {
      id: 'telemetry',
      label: 'Usage Collection',
      path: '/app/management/gibana/telemetry',
      group: 'management',
      icon: 'visMetric',
      order: 49,
    },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
