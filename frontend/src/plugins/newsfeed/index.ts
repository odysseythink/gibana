// frontend/src/plugins/newsfeed/index.ts
import type { PluginDefinition } from '../../core/plugin-types';

export { NewsfeedPanel } from './newsfeed_panel';

export const newsfeedPlugin: PluginDefinition = {
  id: 'newsfeed',
  title: 'Newsfeed',
  dependencies: [],
  routes: [],
  navItems: [],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
