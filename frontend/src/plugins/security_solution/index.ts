import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const SecurityOverview = lazy(() => import('./overview'));
const AlertsPage = lazy(() => import('./alerts_page'));
const RulesPage = lazy(() => import('./rules_page'));
const RuleEditor = lazy(() => import('./rule_editor'));
const ExceptionsPage = lazy(() => import('./exceptions_page'));
const TimelinesPage = lazy(() => import('./timelines_page'));
const TimelineEditor = lazy(() => import('./timeline_editor'));
const NetworkPage = lazy(() => import('./pages/network'));
const HostsPage = lazy(() => import('./pages/hosts'));
const UsersPage = lazy(() => import('./pages/users'));
const EntityAnalyticsPage = lazy(() => import('./pages/entity_analytics'));
const AssetInventoryPage = lazy(() => import('./pages/asset_inventory'));

export const securitySolutionPlugin: PluginDefinition = {
  id: 'security_solution',
  title: 'Security',
  dependencies: [],
  routes: [
    { path: '/app/security', component: SecurityOverview },
    { path: '/app/security/alerts', component: AlertsPage },
    { path: '/app/security/rules', component: RulesPage },
    { path: '/app/security/rules/create', component: RuleEditor },
    { path: '/app/security/rules/:id/edit', component: RuleEditor },
    { path: '/app/security/exceptions', component: ExceptionsPage },
    { path: '/app/security/timelines', component: TimelinesPage },
    { path: '/app/security/timelines/create', component: TimelineEditor },
    { path: '/app/security/timelines/:id', component: TimelineEditor },
    { path: '/app/security/network', component: NetworkPage },
    { path: '/app/security/hosts', component: HostsPage },
    { path: '/app/security/users', component: UsersPage },
    { path: '/app/security/entity_analytics', component: EntityAnalyticsPage },
    { path: '/app/security/asset_inventory', component: AssetInventoryPage },
  ],
  navItems: [
    { id: 'security', label: 'Security', path: '/app/security', group: 'analytics', icon: 'securityApp', order: 85 },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
