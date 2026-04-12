import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const WorkpadListPage = lazy(() => import('./workpad_list'));
const WorkpadEditorPage = lazy(() => import('./workpad_editor'));

export const canvasPlugin: PluginDefinition = {
  id: 'canvas',
  title: 'Canvas',
  dependencies: ['expressions', 'embeddable'],
  routes: [
    { path: '/app/canvas', component: WorkpadListPage },
    { path: '/app/canvas/workpad/:id', component: WorkpadEditorPage },
  ],
  navItems: [
    { id: 'canvas', label: 'Canvas', path: '/app/canvas', group: 'analytics', icon: 'canvasApp', order: 35 },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
