import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const SessionViewPage = lazy(() => import('./session_view'));

export const sessionViewPlugin: PluginDefinition = {
  id: 'session_view',
  title: 'Session View',
  dependencies: [],
  routes: [
    { path: '/app/security/session_view', component: SessionViewPage },
  ],
  navItems: [],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
