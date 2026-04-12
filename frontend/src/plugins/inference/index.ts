import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const InferencePage = lazy(() => import('./inference_page'));

export const inferencePlugin: PluginDefinition = {
  id: 'inference',
  title: 'Inference Endpoints',
  dependencies: [],
  routes: [
    { path: '/app/ml/inference', component: InferencePage },
  ],
  navItems: [],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
