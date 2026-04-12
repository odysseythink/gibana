import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const FindingsPage = lazy(() => import('./findings_page'));
const BenchmarksPage = lazy(() => import('./benchmarks_page'));

export const cloudSecurityPlugin: PluginDefinition = {
  id: 'cloud_security',
  title: 'Cloud Security',
  dependencies: [],
  routes: [
    { path: '/app/security/cloud_security_posture', component: FindingsPage },
    { path: '/app/security/cloud_security_posture/benchmarks', component: BenchmarksPage },
  ],
  navItems: [],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
