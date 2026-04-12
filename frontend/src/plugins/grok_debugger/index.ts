// frontend/src/plugins/grok_debugger/index.ts
import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const GrokDebuggerPage = lazy(() => import('./debugger_page'));

export const grokDebuggerPlugin: PluginDefinition = {
  id: 'grok_debugger',
  title: 'Grok Debugger',
  dependencies: [],
  routes: [
    { path: '/app/dev_tools/grokdebugger', component: GrokDebuggerPage },
  ],
  navItems: [],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
