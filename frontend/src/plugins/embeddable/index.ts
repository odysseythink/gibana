import type { PluginDefinition } from '../../core/plugin-types';
import { EmbeddableFactoryRegistry } from './registry';

export type { EmbeddableApi, EmbeddableFactory, BuildEmbeddableProps, PanelState, SerializedPanelState, SavedObjectReference } from './types';
export type { ContainerChild } from './container';
export { EmbeddableFactoryRegistry } from './registry';
export { EmbeddableContainer } from './container';
export { PresentationPanel } from './panel';

export const embeddableRegistry = new EmbeddableFactoryRegistry();

export const embeddablePlugin: PluginDefinition = {
  id: 'embeddable',
  title: 'Embeddable',
  dependencies: [],
  setup: () => ({ registry: embeddableRegistry }),
  start: () => ({ registry: embeddableRegistry }),
};
