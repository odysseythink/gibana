import type { PluginDefinition } from '../../core/plugin-types';
import { embeddableRegistry } from '../embeddable';
import type { EmbeddableFactory } from '../embeddable/types';
import type { ImageEmbeddableState } from './types';

export { ImageEmbeddable } from './image_embeddable';
export type { ImageEmbeddableState, ImageSizing } from './types';

const IMAGE_EMBEDDABLE_TYPE = 'image';

function registerImageFactory() {
  const factory: EmbeddableFactory<ImageEmbeddableState> = {
    type: IMAGE_EMBEDDABLE_TYPE,
    buildEmbeddable: async ({ initialState, uuid }) => {
      const { ImageEmbeddable } = await import('./image_embeddable');
      const React = (await import('react')).default;

      const state: ImageEmbeddableState = initialState.rawState ?? {
        imageUrl: '',
        sizing: 'contain',
      };

      const api = {
        uuid,
        type: IMAGE_EMBEDDABLE_TYPE,
        serializeState: () => ({ rawState: state }),
        title$: { getValue: () => state.title ?? 'Image' },
      };

      const Component = () =>
        React.createElement(ImageEmbeddable, { state });

      return { api, Component };
    },
  };

  try {
    embeddableRegistry.register(IMAGE_EMBEDDABLE_TYPE, async () => factory as any);
  } catch {
    // Already registered — ignore.
  }
}

registerImageFactory();

export const imageEmbeddablePlugin: PluginDefinition = {
  id: 'image_embeddable',
  title: 'Image',
  dependencies: ['embeddable'],
  setup() {
    return {};
  },
  start() {
    return {};
  },
};
