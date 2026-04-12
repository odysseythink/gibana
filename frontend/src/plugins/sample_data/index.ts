import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const SampleDataPage = lazy(() => import('./sample_data_page'));

export const sampleDataPlugin: PluginDefinition = {
  id: 'sample_data',
  title: 'Sample Data',
  dependencies: [],
  routes: [
    { path: '/app/sample_data', component: SampleDataPage },
  ],
  navItems: [],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
