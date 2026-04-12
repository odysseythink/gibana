// frontend/src/plugins/global_search/index.ts
import type { PluginDefinition } from '../../core/plugin-types';

export { GlobalSearchPopover } from './search_popover';

export const globalSearchPlugin: PluginDefinition = {
  id: 'global_search',
  title: 'Global Search',
  dependencies: [],
  routes: [],
  navItems: [],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
