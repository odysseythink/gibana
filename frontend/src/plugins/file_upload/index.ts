import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const UploadPage = lazy(() => import('./upload_page'));

export const fileUploadPlugin: PluginDefinition = {
  id: 'file_upload',
  title: 'File Upload',
  dependencies: [],
  routes: [
    { path: '/app/file_upload', component: UploadPage },
  ],
  navItems: [
    {
      id: 'file_upload',
      label: 'File Upload',
      path: '/app/file_upload',
      group: 'management',
      icon: 'importAction',
      order: 99,
    },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
