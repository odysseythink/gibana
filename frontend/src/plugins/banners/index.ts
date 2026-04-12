// frontend/src/plugins/banners/index.ts
import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const BannerSettingsPage = lazy(() => import('./banner_settings'));

export const bannersPlugin: PluginDefinition = {
  id: 'banners',
  title: 'Banners',
  dependencies: [],
  routes: [
    { path: '/app/management/kibana/banners', component: BannerSettingsPage },
  ],
  navItems: [
    {
      id: 'banners',
      label: 'Banners',
      path: '/app/management/kibana/banners',
      group: 'management',
      icon: 'visText',
      order: 48,
    },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
