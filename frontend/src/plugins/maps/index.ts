import { lazy } from 'react';
import type { ComponentType } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const MapPage = lazy(() =>
  import('./map_page').then((m) => ({ default: m.default as ComponentType<unknown> }))
);

export { MapEmbeddable } from './map_embeddable';
export { LayerPanel } from './layer_panel';
export type { MapState, MapLayer, MapSettings, GeoDocument } from './types';

export const mapsPlugin: PluginDefinition = {
  id: 'maps',
  title: 'Maps',
  dependencies: ['data'],
  routes: [
    { path: '/app/maps', component: MapPage },
    { path: '/app/maps/:id', component: MapPage },
  ],
  navItems: [
    {
      id: 'maps',
      label: 'Maps',
      path: '/app/maps',
      group: 'analytics',
      order: 36,
    },
  ],
  setup() {
    return {};
  },
  start() {
    return {};
  },
};
