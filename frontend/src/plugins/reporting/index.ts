// frontend/src/plugins/reporting/index.ts
import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const ReportingJobsPage = lazy(() => import('./jobs_page'));

export const reportingPlugin: PluginDefinition = {
  id: 'reporting',
  title: 'Reporting',
  dependencies: [],
  routes: [
    { path: '/app/management/insightsAndAlerting/reporting', component: ReportingJobsPage },
  ],
  navItems: [
    {
      id: 'reporting',
      label: 'Reporting',
      path: '/app/management/insightsAndAlerting/reporting',
      group: 'management',
      icon: 'reportingApp',
      order: 90,
    },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
