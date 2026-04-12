import { lazy } from 'react';
import type { PluginDefinition } from '../../core/plugin-types';

const SnapshotRestorePage = lazy(() => import('./SnapshotRestorePage'));

export const snapshotRestorePlugin: PluginDefinition = {
  id: 'snapshot_restore',
  title: 'Snapshot and Restore',
  dependencies: [],
  routes: [
    { path: '/app/management/data/snapshot_restore', component: SnapshotRestorePage },
  ],
  navItems: [
    {
      id: 'snapshot_restore',
      label: 'Snapshot and Restore',
      path: '/app/management/data/snapshot_restore',
      group: 'management',
      icon: 'storage',
      order: 40,
    },
  ],
  setup(_core) { return {}; },
  start(_core) { return {}; },
};
