// frontend/src/plugins/inspector/index.ts
import type { PluginDefinition } from '../../core/plugin-types';
import type { InspectorViewDef } from './types';

export type { InspectorViewDef, InspectorViewProps, RequestInfo, RequestHandle } from './types';
export { RequestStatus } from './types';
export { RequestAdapter } from './request_adapter';
export { InspectorPanel } from './inspector_panel';

const views: InspectorViewDef[] = [];

export const inspectorPlugin: PluginDefinition = {
  id: 'inspector',
  title: 'Inspector',
  dependencies: [],
  setup() {
    return {
      registerView(view: InspectorViewDef) {
        views.push(view);
      },
    };
  },
  start() {
    return {
      getViews() {
        return [...views];
      },
    };
  },
};
