import type { PluginDefinition } from '../../core/plugin-types';
import { embeddableRegistry } from '../embeddable';
import type { EmbeddableFactory } from '../embeddable/types';
import type { LinksConfig } from './types';

export { LinksEmbeddable } from './links_embeddable';
export { LinksEditor } from './links_editor';
export type { LinksConfig, LinkItem, LinkType } from './types';

const LINKS_EMBEDDABLE_TYPE = 'links';

function registerLinksFactory() {
  const factory: EmbeddableFactory<LinksConfig> = {
    type: LINKS_EMBEDDABLE_TYPE,
    buildEmbeddable: async ({ initialState, uuid }) => {
      const { LinksEmbeddable } = await import('./links_embeddable');
      const React = (await import('react')).default;

      const config: LinksConfig = initialState.rawState ?? { links: [] };

      const api = {
        uuid,
        type: LINKS_EMBEDDABLE_TYPE,
        serializeState: () => ({ rawState: config }),
        title$: { getValue: () => config.title ?? 'Links' },
      };

      const Component = () =>
        React.createElement(LinksEmbeddable, { config });

      return { api, Component };
    },
  };

  try {
    embeddableRegistry.register(LINKS_EMBEDDABLE_TYPE, async () => factory as any);
  } catch {
    // Already registered — ignore.
  }
}

registerLinksFactory();

export const linksPlugin: PluginDefinition = {
  id: 'links',
  title: 'Links',
  dependencies: ['embeddable'],
  setup() {
    return {};
  },
  start() {
    return {};
  },
};
