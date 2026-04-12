import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const InferencePage = lazy(() => import('./inference_page'));

export const searchInferencePlugin: PluginDefinition = {
  id: 'search_inference',
  title: 'Inference Endpoints',
  dependencies: [],
  routes: [
    { path: '/app/search/inference', component: InferencePage },
  ],
  navItems: [],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
