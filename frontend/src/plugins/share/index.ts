// frontend/src/plugins/share/index.ts
import type { PluginDefinition } from '../../core/plugin-types';

export { ShareMenu } from './share_menu';

export const sharePlugin: PluginDefinition = {
  id: 'share',
  title: 'Share',
  dependencies: [],
  routes: [],
  navItems: [],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
