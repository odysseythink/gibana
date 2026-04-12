import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const CasesListPage = lazy(() => import('./CasesListPage'));
const CaseEditorPage = lazy(() => import('./CaseEditorPage'));
const CaseDetailPage = lazy(() => import('./CaseDetailPage'));

export const casesPlugin: PluginDefinition = {
  id: 'cases',
  title: 'Cases',
  dependencies: [],
  routes: [
    { path: '/app/cases', component: CasesListPage },
    { path: '/app/cases/edit/:id', component: CaseEditorPage },
    { path: '/app/cases/:id', component: CaseDetailPage },
  ],
  navItems: [
    { id: 'cases', label: 'Cases', path: '/app/cases', group: 'analytics', icon: 'casesApp', order: 70 },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
