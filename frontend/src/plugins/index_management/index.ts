import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const IndexListPage = lazy(() => import('./IndexListPage'));
const TemplatesPage = lazy(() => import('./TemplatesPage'));

export const indexManagementPlugin: PluginDefinition = {
  id: 'index_management',
  title: 'Index Management',
  dependencies: [],
  routes: [
    { path: '/app/management/data/index_management', component: IndexListPage },
    { path: '/app/management/data/index_management/templates', component: TemplatesPage },
  ],
  navItems: [
    { id: 'index_management', label: 'Index Management', path: '/app/management/data/index_management', group: 'management', icon: 'indexSettings', order: 20 },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
