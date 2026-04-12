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
} from '@elastic/eui';
import {
  listFollowerIndices,
  listAutoFollowPatterns,
  pauseFollowerIndex,
  resumeFollowerIndex,
  FollowerIndex,
  AutoFollowPattern,
} from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';
import { CreateFollowerFlyout } from './CreateFollowerFlyout';
import { CreateAutoFollowFlyout } from './CreateAutoFollowFlyout';

type TabId = 'follower_indices' | 'auto_follow';

export default function CCRPage() {
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabId>('follower_indices');
  const [createFollowerOpen, setCreateFollowerOpen] = useState(false);
  const [createAutoFollowOpen, setCreateAutoFollowOpen] = useState(false);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Cross-Cluster Replication' },
    ]);
  }, [setBreadcrumbs]);

  const { data: followerIndices = [], isLoading: fiLoading, error: fiError } = useQuery({
    queryKey: ['ccr_follower_indices'],
    queryFn: listFollowerIndices,
  });

  const { data: autoFollowPatterns = [], isLoading: afpLoading } = useQuery({
    queryKey: ['ccr_auto_follow_patterns'],
    queryFn: listAutoFollowPatterns,
    enabled: activeTab === 'auto_follow',
  });

  const pauseMutation = useMutation({
    mutationFn: pauseFollowerIndex,
    onSuccess: (_, name) => {
      queryClient.invalidateQueries({ queryKey: ['ccr_follower_indices'] });
      toasts.addSuccess(`Paused ${name}`);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Failed to pause' }),
  });

  const resumeMutation = useMutation({
    mutationFn: resumeFollowerIndex,
    onSuccess: (_, name) => {
      queryClient.invalidateQueries({ queryKey: ['ccr_follower_indices'] });
      toasts.addSuccess(`Resumed ${name}`);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Failed to resume' }),
  });

  const fiColumns: Array<EuiBasicTableColumn<FollowerIndex>> = [
    { field: 'name', name: 'Follower index' },
    { field: 'remote_cluster', name: 'Remote cluster' },
    { field: 'leader_index', name: 'Leader index' },
    {
      field: 'status',
      name: 'Status',
      render: (s: string) => s ? <EuiBadge color={s === 'active' ? 'success' : 'warning'}>{s}</EuiBadge> : '-',
    },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Pause',
          description: 'Pause replication',
          icon: 'pause',
          type: 'icon',
          onClick: (item: FollowerIndex) => pauseMutation.mutate(item.name),
        },
        {
          name: 'Resume',
          description: 'Resume replication',
          icon: 'play',
          type: 'icon',
          onClick: (item: FollowerIndex) => resumeMutation.mutate(item.name),
        },
      ],
    },
  ];

  const afpColumns: Array<EuiBasicTableColumn<AutoFollowPattern>> = [
    { field: 'name', name: 'Name' },
    { field: 'remote_cluster', name: 'Remote cluster' },
    {
      field: 'leader_index_patterns',
      name: 'Leader patterns',
      render: (patterns: string[]) => patterns?.join(', ') ?? '-',
    },
    { field: 'follow_index_pattern', name: 'Follow pattern', render: (p: string) => p || '-' },
  ];

  if (fiLoading) return <EuiPageTemplate.Section><EuiLoadingSpinner size="xl" /></EuiPageTemplate.Section>;
  if (fiError) return (
    <EuiPageTemplate.Section>
      <EuiCallOut title="Could not load follower indices" color="danger" iconType="alert">
        <p>{(fiError as Error).message}</p>
      </EuiCallOut>
    </EuiPageTemplate.Section>
  );

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle><h1>Cross-Cluster Replication</h1></EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          {activeTab === 'follower_indices' ? (
            <EuiButton fill onClick={() => setCreateFollowerOpen(true)}>Add follower index</EuiButton>
          ) : (
            <EuiButton fill onClick={() => setCreateAutoFollowOpen(true)}>Create auto-follow pattern</EuiButton>
          )}
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      <EuiTabs>
        <EuiTab isSelected={activeTab === 'follower_indices'} onClick={() => setActiveTab('follower_indices')}>
          Follower indices
        </EuiTab>
        <EuiTab isSelected={activeTab === 'auto_follow'} onClick={() => setActiveTab('auto_follow')}>
          Auto-follow patterns
        </EuiTab>
      </EuiTabs>
      <EuiSpacer />
      {activeTab === 'follower_indices' && (
        followerIndices.length === 0 ? (
          <EuiEmptyPrompt
            iconType="cluster"
            title={<h2>No follower indices</h2>}
            body={<p>Set up cross-cluster replication by adding a follower index.</p>}
            actions={<EuiButton fill onClick={() => setCreateFollowerOpen(true)}>Add follower index</EuiButton>}
          />
        ) : (
          <EuiBasicTable items={followerIndices} columns={fiColumns} />
        )
      )}
      {activeTab === 'auto_follow' && (
        afpLoading ? <EuiLoadingSpinner /> : (
          autoFollowPatterns.length === 0 ? (
            <EuiEmptyPrompt
              iconType="cluster"
              title={<h2>No auto-follow patterns</h2>}
              body={<p>Auto-follow patterns automatically replicate new matching indices.</p>}
              actions={<EuiButton fill onClick={() => setCreateAutoFollowOpen(true)}>Create pattern</EuiButton>}
            />
          ) : (
            <EuiBasicTable items={autoFollowPatterns} columns={afpColumns} />
          )
        )
      )}

      {createFollowerOpen && (
        <CreateFollowerFlyout
          onClose={() => setCreateFollowerOpen(false)}
          onSuccess={() => {
            setCreateFollowerOpen(false);
            queryClient.invalidateQueries({ queryKey: ['ccr_follower_indices'] });
            toasts.addSuccess('Follower index created');
          }}
        />
      )}

      {createAutoFollowOpen && (
        <CreateAutoFollowFlyout
          onClose={() => setCreateAutoFollowOpen(false)}
          onSuccess={() => {
            setCreateAutoFollowOpen(false);
            queryClient.invalidateQueries({ queryKey: ['ccr_auto_follow_patterns'] });
            toasts.addSuccess('Auto-follow pattern created');
          }}
        />
      )}
    </EuiPageTemplate.Section>
  );
}
