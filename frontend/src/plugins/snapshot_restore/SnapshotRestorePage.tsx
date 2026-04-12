import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiButton,
  EuiBasicTable,
  EuiBasicTableColumn,
  EuiEmptyPrompt,
  EuiSpacer,
  EuiFlexGroup,
  EuiFlexItem,
  EuiLoadingSpinner,
  EuiCallOut,
  EuiTabs,
  EuiTab,
  EuiBadge,
  EuiConfirmModal,
} from '@elastic/eui';
import {
  listRepositories,
  listSnapshots,
  deleteRepository,
  createSnapshot,
  restoreSnapshot,
  Repository,
  Snapshot,
} from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';
import { RepositoryFlyout } from './RepositoryFlyout';
import { CreateSnapshotFlyout } from './CreateSnapshotFlyout';

type TabId = 'repositories' | 'snapshots';

export default function SnapshotRestorePage() {
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabId>('repositories');
  const [repoFlyoutOpen, setRepoFlyoutOpen] = useState(false);
  const [snapshotFlyoutOpen, setSnapshotFlyoutOpen] = useState(false);
  const [deleteRepoName, setDeleteRepoName] = useState<string | null>(null);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Snapshot and Restore' },
    ]);
  }, [setBreadcrumbs]);

  const { data: repositories = [], isLoading: reposLoading, error: reposError } = useQuery({
    queryKey: ['snapshot_repositories'],
    queryFn: listRepositories,
  });

  const { data: snapshots = [], isLoading: snapsLoading } = useQuery({
    queryKey: ['snapshots'],
    queryFn: listSnapshots,
    enabled: activeTab === 'snapshots',
  });

  const deleteRepoMutation = useMutation({
    mutationFn: deleteRepository,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['snapshot_repositories'] });
      toasts.addSuccess(`Repository ${deleteRepoName} deleted`);
      setDeleteRepoName(null);
    },
    onError: (err: Error) => {
      toasts.addError(err, { title: 'Failed to delete repository' });
    },
  });

  const repoColumns: Array<EuiBasicTableColumn<Repository>> = [
    { field: 'name', name: 'Name' },
    { field: 'type', name: 'Type', render: (t: string) => <EuiBadge>{t}</EuiBadge> },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Delete',
          description: 'Delete repository',
          icon: 'trash',
          color: 'danger',
          type: 'icon',
          onClick: (item: Repository) => setDeleteRepoName(item.name),
        },
      ],
    },
  ];

  const snapColumns: Array<EuiBasicTableColumn<Snapshot>> = [
    { field: 'snapshot', name: 'Snapshot' },
    { field: 'repository', name: 'Repository' },
    { field: 'state', name: 'State', render: (s: string) => s ? <EuiBadge color={s === 'SUCCESS' ? 'success' : 'warning'}>{s}</EuiBadge> : '-' },
    {
      field: 'indices',
      name: 'Indices',
      render: (indices: string[]) => <EuiBadge>{indices?.length ?? 0}</EuiBadge>,
    },
  ];

  if (reposLoading) {
    return (
      <EuiPageTemplate.Section>
        <EuiLoadingSpinner size="xl" />
      </EuiPageTemplate.Section>
    );
  }

  if (reposError) {
    return (
      <EuiPageTemplate.Section>
        <EuiCallOut title="Could not load repositories" color="danger" iconType="alert">
          <p>{(reposError as Error).message}</p>
        </EuiCallOut>
      </EuiPageTemplate.Section>
    );
  }

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle>
            <h1>Snapshot and Restore</h1>
          </EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          {activeTab === 'repositories' ? (
            <EuiButton fill onClick={() => setRepoFlyoutOpen(true)}>
              Register repository
            </EuiButton>
          ) : (
            <EuiButton fill onClick={() => setSnapshotFlyoutOpen(true)}>
              Take snapshot
            </EuiButton>
          )}
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      <EuiTabs>
        <EuiTab isSelected={activeTab === 'repositories'} onClick={() => setActiveTab('repositories')}>
          Repositories
        </EuiTab>
        <EuiTab isSelected={activeTab === 'snapshots'} onClick={() => setActiveTab('snapshots')}>
          Snapshots
        </EuiTab>
      </EuiTabs>
      <EuiSpacer />
      {activeTab === 'repositories' && (
        repositories.length === 0 ? (
          <EuiEmptyPrompt
            iconType="storage"
            title={<h2>No repositories</h2>}
            body={<p>Register a repository to store snapshots.</p>}
            actions={<EuiButton fill onClick={() => setRepoFlyoutOpen(true)}>Register repository</EuiButton>}
          />
        ) : (
          <EuiBasicTable items={repositories} columns={repoColumns} />
        )
      )}
      {activeTab === 'snapshots' && (
        snapsLoading ? <EuiLoadingSpinner /> : (
          snapshots.length === 0 ? (
            <EuiEmptyPrompt
              iconType="storage"
              title={<h2>No snapshots</h2>}
              body={<p>Take a snapshot to back up your data.</p>}
            />
          ) : (
            <EuiBasicTable items={snapshots} columns={snapColumns} />
          )
        )
      )}

      {repoFlyoutOpen && (
        <RepositoryFlyout
          onClose={() => setRepoFlyoutOpen(false)}
          onSuccess={() => {
            setRepoFlyoutOpen(false);
            queryClient.invalidateQueries({ queryKey: ['snapshot_repositories'] });
            toasts.addSuccess('Repository registered');
          }}
        />
      )}

      {snapshotFlyoutOpen && (
        <CreateSnapshotFlyout
          repositories={repositories}
          onClose={() => setSnapshotFlyoutOpen(false)}
          onSuccess={() => {
            setSnapshotFlyoutOpen(false);
            queryClient.invalidateQueries({ queryKey: ['snapshots'] });
            toasts.addSuccess('Snapshot started');
          }}
        />
      )}

      {deleteRepoName && (
        <EuiConfirmModal
          title={`Delete repository ${deleteRepoName}?`}
          onCancel={() => setDeleteRepoName(null)}
          onConfirm={() => deleteRepoMutation.mutate(deleteRepoName)}
          cancelButtonText="Cancel"
          confirmButtonText="Delete"
          buttonColor="danger"
        >
          <p>This will delete the repository configuration. Existing snapshots will not be removed.</p>
        </EuiConfirmModal>
      )}
    </EuiPageTemplate.Section>
  );
}
