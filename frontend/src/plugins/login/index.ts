import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const LoginPage = lazy(() => import('./LoginPage'));

export const loginPlugin: PluginDefinition = {
  id: 'login',
  title: 'Login',
  dependencies: [],
  routes: [
    { path: '/login', component: LoginPage, chromeless: true },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
