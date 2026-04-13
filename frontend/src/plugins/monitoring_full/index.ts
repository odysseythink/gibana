// frontend/src/plugins/monitoring_full/index.ts
import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const ClusterOverviewPage = lazy(() => import('./cluster_overview'));
const ElasticsearchNodesPage = lazy(() => import('./elasticsearch_nodes'));
const GibanaInstancesPage = lazy(() => import('./gibana_instances'));
const LogstashNodesPage = lazy(() => import('./logstash_nodes'));

export const monitoringFullPlugin: PluginDefinition = {
  id: 'monitoring_full',
  title: 'Monitoring',
  dependencies: [],
  routes: [
    { path: '/app/monitoring', component: ClusterOverviewPage },
    { path: '/app/monitoring/elasticsearch', component: ElasticsearchNodesPage },
    { path: '/app/monitoring/gibana', component: GibanaInstancesPage },
    { path: '/app/monitoring/logstash', component: LogstashNodesPage },
  ],
  navItems: [
    {
      id: 'monitoring_full',
      label: 'Stack Monitoring',
      path: '/app/monitoring',
      group: 'management',
      icon: 'monitoringApp',
      order: 100,
    },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
