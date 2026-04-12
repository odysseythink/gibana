import { lazy } from 'react';
import type { ComponentType } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const LensEditorPage = lazy(() => import('./editor/editor_frame').then(m => ({ default: m.EditorFrame as ComponentType<unknown> })));

export const lensPlugin: PluginDefinition = {
  id: 'lens',
  title: 'Lens',
  dependencies: ['data', 'embeddable', 'expressions'],
  routes: [
    { path: '/app/lens', component: LensEditorPage },
    { path: '/app/lens/edit/:id', component: LensEditorPage },
  ],
  navItems: [
    { id: 'lens', label: 'Lens', path: '/app/lens', group: 'analytics', order: 25 },
  ],
  setup(core) {
    // Register Lens embeddable factory with the embeddable registry
    return {};
  },
  start(core) {
    return {};
  },
};
