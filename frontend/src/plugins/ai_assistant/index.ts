import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const ChatPanelPage = lazy(() => import('./chat_panel'));
const KnowledgeBasePage = lazy(() => import('./knowledge_base'));

export const aiAssistantPlugin: PluginDefinition = {
  id: 'ai_assistant',
  title: 'AI Assistant',
  dependencies: [],
  routes: [
    { path: '/app/ai_assistant', component: ChatPanelPage },
    { path: '/app/ai_assistant/knowledge_base', component: KnowledgeBasePage },
  ],
  navItems: [
    {
      id: 'ai_assistant',
      label: 'AI Assistant',
      path: '/app/ai_assistant',
      group: 'analytics',
      icon: 'sparkles',
      order: 90,
    },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
