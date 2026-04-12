import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const AIOpsOverviewPage = lazy(() => import('./aiops_overview'));
const LogRateAnalysisPage = lazy(() => import('./log_rate_analysis'));
const ChangePointDetectionPage = lazy(() => import('./change_point_detection'));

export const aiopsPlugin: PluginDefinition = {
  id: 'aiops',
  title: 'AIOps',
  dependencies: [],
  routes: [
    { path: '/app/ml/aiops', component: AIOpsOverviewPage },
    { path: '/app/ml/aiops/log_rate', component: LogRateAnalysisPage },
    { path: '/app/ml/aiops/change_points', component: ChangePointDetectionPage },
  ],
  navItems: [],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
