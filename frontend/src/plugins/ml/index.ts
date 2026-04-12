import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const MLOverviewPage = lazy(() => import('./overview_page'));
const AnomalyDetectionPage = lazy(() => import('./anomaly_detection_page'));
const DataFrameAnalyticsPage = lazy(() => import('./data_frame_analytics_page'));
const TrainedModelsPage = lazy(() => import('./trained_models_page'));

export const mlPlugin: PluginDefinition = {
  id: 'ml',
  title: 'Machine Learning',
  dependencies: [],
  routes: [
    { path: '/app/ml', component: MLOverviewPage },
    { path: '/app/ml/anomaly_detection', component: AnomalyDetectionPage },
    { path: '/app/ml/data_frame_analytics', component: DataFrameAnalyticsPage },
    { path: '/app/ml/trained_models', component: TrainedModelsPage },
  ],
  navItems: [
    {
      id: 'ml',
      label: 'Machine Learning',
      path: '/app/ml',
      group: 'analytics',
      icon: 'machineLearningApp',
      order: 88,
    },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
