import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const IntegrationsPage = lazy(() => import('./integrations_page'));
const IntegrationDetailPage = lazy(() => import('./integration_detail'));
const InstalledPage = lazy(() => import('./installed_page'));

export const integrationsPlugin: PluginDefinition = {
  id: 'integrations',
  title: 'Integrations',
  dependencies: [],
  routes: [
    { path: '/app/integrations', component: IntegrationsPage },
    { path: '/app/integrations/detail/:pkgName', component: IntegrationDetailPage },
    { path: '/app/integrations/installed', component: InstalledPage },
  ],
  navItems: [
    {
      id: 'integrations',
      label: 'Integrations',
      path: '/app/integrations',
      group: 'management',
      icon: 'package',
      order: 97,
    },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
