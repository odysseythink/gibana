import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const K8sPage = lazy(() => import('./k8s_page'));

export const kubernetesSecurityPlugin: PluginDefinition = {
  id: 'kubernetes_security',
  title: 'Kubernetes Security',
  dependencies: [],
  routes: [
    { path: '/app/security/kubernetes', component: K8sPage },
  ],
  navItems: [],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
