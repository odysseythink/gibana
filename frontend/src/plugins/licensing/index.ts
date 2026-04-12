// frontend/src/plugins/licensing/index.ts
import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const LicensePage = lazy(() => import('./license_page'));

export const licensingPlugin: PluginDefinition = {
  id: 'licensing',
  title: 'License Management',
  dependencies: [],
  routes: [
    { path: '/app/management/stack/license_management', component: LicensePage },
  ],
  navItems: [
    {
      id: 'license_management',
      label: 'License Management',
      path: '/app/management/stack/license_management',
      group: 'management',
      icon: 'managementApp',
      order: 92,
    },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
