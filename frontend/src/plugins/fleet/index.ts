import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const AgentsPage = lazy(() => import('./agents_page'));
const PoliciesPage = lazy(() => import('./policies_page'));
const EnrollmentTokensPage = lazy(() => import('./enrollment_tokens_page'));
const FleetSettingsPage = lazy(() => import('./settings_page'));

export const fleetPlugin: PluginDefinition = {
  id: 'fleet',
  title: 'Fleet',
  dependencies: [],
  routes: [
    { path: '/app/fleet', component: AgentsPage },
    { path: '/app/fleet/agents', component: AgentsPage },
    { path: '/app/fleet/policies', component: PoliciesPage },
    { path: '/app/fleet/enrollment-tokens', component: EnrollmentTokensPage },
    { path: '/app/fleet/settings', component: FleetSettingsPage },
  ],
  navItems: [
    {
      id: 'fleet',
      label: 'Fleet',
      path: '/app/fleet',
      group: 'management',
      icon: 'fleetApp',
      order: 95,
    },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
