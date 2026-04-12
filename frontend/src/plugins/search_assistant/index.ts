import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const ChatPanel = lazy(() => import('./chat_panel'));

export const searchAssistantPlugin: PluginDefinition = {
  id: 'search_assistant',
  title: 'Search Assistant',
  dependencies: [],
  routes: [
    { path: '/app/search/assistant', component: ChatPanel },
  ],
  navItems: [],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
