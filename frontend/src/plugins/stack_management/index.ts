import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const AdvancedSettingsPage = lazy(() => import('./AdvancedSettingsPage'));
const UsersPage = lazy(() => import('./UsersPage'));
const RolesPage = lazy(() => import('./RolesPage'));
const MonitoringPage = lazy(() => import('./MonitoringPage'));

export const stackManagementPlugin: PluginDefinition = {
  id: 'stack_management',
  title: 'Stack Management',
  dependencies: [],
  routes: [
    { path: '/app/management/kibana/settings', component: AdvancedSettingsPage },
    { path: '/app/management/security/users', component: UsersPage },
    { path: '/app/management/security/roles', component: RolesPage },
    { path: '/app/management/monitoring', component: MonitoringPage },
  ],
  navItems: [
    { id: 'advanced_settings', label: 'Advanced Settings', path: '/app/management/kibana/settings', group: 'management', icon: 'gear', order: 50 },
    { id: 'users', label: 'Users', path: '/app/management/security/users', group: 'management', icon: 'user', order: 60 },
    { id: 'roles', label: 'Roles', path: '/app/management/security/roles', group: 'management', icon: 'users', order: 70 },
    { id: 'monitoring', label: 'Monitoring', path: '/app/management/monitoring', group: 'management', icon: 'monitoringApp', order: 80 },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
