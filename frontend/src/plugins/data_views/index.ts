import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const DataViewList = lazy(() => import('./DataViewList'));
const DataViewEditor = lazy(() => import('./DataViewEditor'));

export const dataViewsPlugin: PluginDefinition = {
  id: 'data_views',
  title: 'Data Views',
  dependencies: [],
  routes: [
    { path: '/app/management/kibana/dataViews', component: DataViewList },
    { path: '/app/management/kibana/dataViews/create', component: DataViewEditor },
    { path: '/app/management/kibana/dataViews/:id', component: DataViewEditor },
  ],
  navItems: [
    { id: 'data_views', label: 'Data Views', path: '/app/management/kibana/dataViews', group: 'management', icon: 'indexPatternApp', order: 10 },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
