import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const PipelineListPage = lazy(() => import('./PipelineListPage'));

export const ingestPipelinesPlugin: PluginDefinition = {
  id: 'ingest_pipelines',
  title: 'Ingest Pipelines',
  dependencies: [],
  routes: [
    { path: '/app/management/ingest/pipelines', component: PipelineListPage },
  ],
  navItems: [
    {
      id: 'ingest_pipelines',
      label: 'Ingest Pipelines',
      path: '/app/management/ingest/pipelines',
      group: 'management',
      icon: 'pipelineApp',
      order: 30,
    },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
