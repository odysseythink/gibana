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
  EuiConfirmModal,
  EuiHealth,
} from '@elastic/eui';
import { listRemoteClusters, deleteRemoteCluster, RemoteCluster } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';
import { RemoteClusterFlyout } from './RemoteClusterFlyout';

export default function RemoteClustersPage() {
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const [flyoutOpen, setFlyoutOpen] = useState(false);
  const [editCluster, setEditCluster] = useState<RemoteCluster | null>(null);
  const [deleteName, setDeleteName] = useState<string | null>(null);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Remote Clusters' },
    ]);
  }, [setBreadcrumbs]);

  const { data: clusters = [], isLoading, error } = useQuery({
    queryKey: ['remote_clusters'],
    queryFn: listRemoteClusters,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteRemoteCluster,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['remote_clusters'] });
      toasts.addSuccess(`Remote cluster ${deleteName} removed`);
      setDeleteName(null);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Failed to remove cluster' }),
  });

  const columns: Array<EuiBasicTableColumn<RemoteCluster>> = [
    {
      field: 'name',
      name: 'Name',
      render: (name: string, item: RemoteCluster) => (
        <a onClick={() => { setEditCluster(item); setFlyoutOpen(true); }}>{name}</a>
      ),
    },
    {
      field: 'connected',
      name: 'Connection',
      render: (connected: boolean) => (
        <EuiHealth color={connected ? 'success' : 'danger'}>
          {connected ? 'Connected' : 'Not connected'}
        </EuiHealth>
      ),
    },
    {
      field: 'seeds',
      name: 'Seeds',
      render: (seeds: string[]) => seeds?.join(', ') || '-',
    },
    {
      field: 'proxy_address',
      name: 'Proxy address',
      render: (addr: string) => addr || '-',
    },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Edit',
          description: 'Edit cluster',
          icon: 'pencil',
          type: 'icon',
          onClick: (item: RemoteCluster) => { setEditCluster(item); setFlyoutOpen(true); },
        },
        {
          name: 'Remove',
          description: 'Remove cluster',
          icon: 'trash',
          color: 'danger',
          type: 'icon',
          onClick: (item: RemoteCluster) => setDeleteName(item.name),
        },
      ],
    },
  ];

  if (isLoading) return <EuiPageTemplate.Section><EuiLoadingSpinner size="xl" /></EuiPageTemplate.Section>;
  if (error) return (
    <EuiPageTemplate.Section>
      <EuiCallOut title="Could not load remote clusters" color="danger" iconType="alert">
        <p>{(error as Error).message}</p>
      </EuiCallOut>
    </EuiPageTemplate.Section>
  );

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle><h1>Remote Clusters</h1></EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill onClick={() => { setEditCluster(null); setFlyoutOpen(true); }}>
            Add remote cluster
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      {clusters.length === 0 ? (
        <EuiEmptyPrompt
          iconType="cluster"
          title={<h2>No remote clusters</h2>}
          body={<p>Add a remote cluster to enable cross-cluster search and replication.</p>}
          actions={<EuiButton fill onClick={() => setFlyoutOpen(true)}>Add remote cluster</EuiButton>}
        />
      ) : (
        <EuiBasicTable items={clusters} columns={columns} />
      )}

      {flyoutOpen && (
        <RemoteClusterFlyout
          cluster={editCluster ?? undefined}
          onClose={() => { setFlyoutOpen(false); setEditCluster(null); }}
          onSuccess={() => {
            setFlyoutOpen(false);
            setEditCluster(null);
            queryClient.invalidateQueries({ queryKey: ['remote_clusters'] });
            toasts.addSuccess(editCluster ? 'Remote cluster updated' : 'Remote cluster added');
          }}
        />
      )}

      {deleteName && (
        <EuiConfirmModal
          title={`Remove ${deleteName}?`}
          onCancel={() => setDeleteName(null)}
          onConfirm={() => deleteMutation.mutate(deleteName)}
          cancelButtonText="Cancel"
          confirmButtonText="Remove"
          buttonColor="danger"
        >
          <p>This will remove the remote cluster configuration.</p>
        </EuiConfirmModal>
      )}
    </EuiPageTemplate.Section>
  );
}
