import React from 'react';
import type { EmbeddableFactory, BuildEmbeddableProps, EmbeddableApi } from '../../embeddable/types';
import type { LensAttributes } from '../types';
import { LensEmbeddable } from './lens_embeddable';

export const LENS_EMBEDDABLE_TYPE = 'lens';

export function createLensEmbeddableFactory(): EmbeddableFactory {
  return {
    type: LENS_EMBEDDABLE_TYPE,
    async buildEmbeddable(props: BuildEmbeddableProps) {
      const { initialState, uuid } = props;
      const attributes = initialState.rawState as LensAttributes;

      const api: EmbeddableApi = {
        uuid,
        type: LENS_EMBEDDABLE_TYPE,
        serializeState: () => ({ rawState: attributes }),
        title$: { getValue: () => attributes.title },
      };

      const Component = () => React.createElement(LensEmbeddable, { attributes });

      return { api, Component };
    },
  };
}
