import { lazy } from 'react';
import React from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const DashboardListPage = lazy(() => import('./DashboardListPage'));
const DashboardPage = lazy(() => import('./DashboardPage'));

// Wrapper components to pass the mode prop
const DashboardViewPage = () => React.createElement(DashboardPage as any, { mode: 'view' });
const DashboardEditPage = () => React.createElement(DashboardPage as any, { mode: 'edit' });

export const dashboardPlugin: PluginDefinition = {
  id: 'dashboard',
  title: 'Dashboard',
  dependencies: [],
  routes: [
    { path: '/app/dashboards', component: DashboardListPage },
    { path: '/app/dashboards/view/:id', component: DashboardViewPage as any },
    { path: '/app/dashboards/edit/:id', component: DashboardEditPage as any },
  ],
  navItems: [
    { id: 'dashboard', label: 'Dashboard', path: '/app/dashboards', group: 'analytics', icon: 'dashboardApp', order: 20 },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
