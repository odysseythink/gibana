import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const FlamegraphPage = lazy(() => import('./flamegraph'));
const StackTracesPage = lazy(() => import('./stacktraces_page'));

export const profilingPlugin: PluginDefinition = {
  id: 'profiling',
  title: 'Profiling',
  dependencies: [],
  routes: [
    { path: '/app/profiling', component: StackTracesPage },
    { path: '/app/profiling/flamegraphs', component: FlamegraphPage },
  ],
  navItems: [
    { id: 'profiling', label: 'Profiling', path: '/app/profiling', group: 'analytics', icon: 'watchesApp', order: 83 },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
