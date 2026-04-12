// frontend/src/plugins/saved_objects_tagging/index.ts
import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const TagsPage = lazy(() => import('./tags_page'));

export const savedObjectsTaggingPlugin: PluginDefinition = {
  id: 'saved_objects_tagging',
  title: 'Tags',
  dependencies: [],
  routes: [
    { path: '/app/management/kibana/tags', component: TagsPage },
  ],
  navItems: [
    {
      id: 'saved_objects_tags',
      label: 'Tags',
      path: '/app/management/kibana/tags',
      group: 'management',
      icon: 'tag',
      order: 47,
    },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
