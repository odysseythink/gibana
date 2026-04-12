import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const TransformList = lazy(() => import('./transform_list'));

export const transformsPlugin: PluginDefinition = {
  id: 'transforms',
  title: 'Transforms',
  dependencies: [],
  routes: [
    { path: '/app/management/data/transforms', component: TransformList },
  ],
  navItems: [
    {
      id: 'transforms',
      label: 'Transforms',
      path: '/app/management/data/transforms',
      group: 'management',
      icon: 'cluster',
      order: 30,
    },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
