// frontend/src/plugins/logstash/index.ts
import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const PipelinesPage = lazy(() => import('./pipelines_page'));

export const logstashPlugin: PluginDefinition = {
  id: 'logstash',
  title: 'Logstash',
  dependencies: [],
  routes: [
    { path: '/app/management/ingest/pipelines_logstash', component: PipelinesPage },
  ],
  navItems: [
    {
      id: 'logstash_pipelines',
      label: 'Logstash Pipelines',
      path: '/app/management/ingest/pipelines_logstash',
      group: 'management',
      icon: 'logstashApp',
      order: 55,
    },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
