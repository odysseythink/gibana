import type { PluginDefinition } from '../../core/plugin-types';
import { embeddableRegistry } from '../embeddable';
import type { EmbeddableFactory } from '../embeddable/types';
import type { ControlGroupInput } from './types';

// Re-export components for use by other plugins (e.g. dashboard)
export { ControlGroup } from './control_group';
export { ControlEditor } from './control_editor';
export { RangeSlider } from './range_slider';
export { OptionsList } from './options_list';
export type { ControlConfig, ControlGroupInput, ControlOptions, ControlType, ControlOutput } from './types';

const CONTROL_GROUP_TYPE = 'control_group';

/**
 * Embeddable factory that wraps ControlGroup so dashboards can embed a
 * control panel as a first-class panel type.
 */
function registerControlGroupFactory() {
  const factory: EmbeddableFactory<ControlGroupInput> = {
    type: CONTROL_GROUP_TYPE,
    buildEmbeddable: async ({ initialState, uuid }) => {
      const { ControlGroup } = await import('./control_group');
      const React = (await import('react')).default;

      let currentFilters: import('./types').Filter[] = [];

      const api = {
        uuid,
        type: CONTROL_GROUP_TYPE,
        serializeState: () => ({ rawState: initialState.rawState }),
        title$: { getValue: () => 'Controls' },
      };

      const Component = () =>
        React.createElement(ControlGroup, {
          input: initialState.rawState,
          onFiltersChange: (filters: import('./types').Filter[]) => {
            currentFilters = filters;
          },
        });

      return { api, Component };
    },
  };

  try {
    embeddableRegistry.register(CONTROL_GROUP_TYPE, async () => factory as any);
  } catch {
    // Already registered (e.g. hot module reload) — ignore.
  }
}

registerControlGroupFactory();

export const controlsPlugin: PluginDefinition = {
  id: 'controls',
  title: 'Controls',
  dependencies: ['data', 'embeddable'],
  setup: () => ({}),
  start: () => ({}),
};
