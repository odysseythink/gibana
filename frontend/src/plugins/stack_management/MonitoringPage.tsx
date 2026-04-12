// frontend/src/plugins/stack_management/MonitoringPage.tsx
import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiFlexGroup,
  EuiFlexItem,
  EuiStat,
  EuiHealth,
  EuiPanel,
  EuiSpacer,
  EuiBasicTable,
  EuiLoadingSpinner,
  EuiCallOut,
  EuiBadge,
} from '@elastic/eui';
import { getClusterHealth, listNodes, Node } from './service';
import { useChrome } from '../../services/chrome';

export default function MonitoringPage() {
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Monitoring' },
    ]);
  }, [setBreadcrumbs]);

  const { data: health, isLoading: loadingHealth, error: healthError } = useQuery({
    queryKey: ['cluster-health'],
    queryFn: getClusterHealth,
    refetchInterval: 10000, // Refresh every 10 seconds
  });

  const { data: nodes = [], isLoading: loadingNodes } = useQuery({
    queryKey: ['nodes'],
    queryFn: listNodes,
    refetchInterval: 30000,
  });

  if (loadingHealth || loadingNodes) return <EuiPageTemplate.Section><EuiLoadingSpinner size="xl" /></EuiPageTemplate.Section>;
  if (healthError) {
    return (
      <EuiPageTemplate.Section>
        <EuiCallOut color="danger" iconType="alert" title="Cluster health unavailable">
          <p>{(healthError as Error).message}</p>
        </EuiCallOut>
      </EuiPageTemplate.Section>
    );
  }

  const statusColor = health?.status === 'green' ? 'success' : health?.status === 'yellow' ? 'warning' : 'danger';

  const nodeColumns = [
    { field: 'name', name: 'Node name' },
    { field: 'ip', name: 'IP address' },
    {
      field: 'master',
      name: 'Master',
      render: (m: string) => m === '*' ? <EuiBadge color="primary">master</EuiBadge> : '-',
    },
    {
      field: 'roles',
      name: 'Roles',
      render: (r: string) => (r || '').split(',').map(role => (
        <EuiBadge key={role} color="hollow" style={{ marginRight: 4 }}>{role.trim()}</EuiBadge>
      )),
    },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Monitoring</h1></EuiTitle>
      <EuiSpacer />

      <EuiTitle size="s"><h2>Cluster</h2></EuiTitle>
      <EuiSpacer size="s" />
      <EuiPanel hasBorder>
        <EuiFlexGroup>
          <EuiFlexItem>
            <EuiStat
              title={<EuiHealth color={statusColor}>{health?.status || 'unknown'}</EuiHealth>}
              description="Status"
              titleSize="m"
            />
          </EuiFlexItem>
          <EuiFlexItem>
            <EuiStat
              title={health?.cluster_name || '-'}
              description="Cluster name"
              titleSize="m"
            />
          </EuiFlexItem>
          <EuiFlexItem>
            <EuiStat
              title={String(health?.number_of_nodes || 0)}
              description="Nodes"
              titleSize="m"
            />
          </EuiFlexItem>
          <EuiFlexItem>
            <EuiStat
              title={String(health?.active_primary_shards || 0)}
              description="Primary shards"
              titleSize="m"
            />
          </EuiFlexItem>
          <EuiFlexItem>
            <EuiStat
              title={String(health?.active_shards || 0)}
              description="Total shards"
              titleSize="m"
            />
          </EuiFlexItem>
          <EuiFlexItem>
            <EuiStat
              title={String(health?.unassigned_shards || 0)}
              description="Unassigned shards"
              titleSize="m"
              titleColor={health?.unassigned_shards ? 'danger' : 'subdued'}
            />
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiPanel>
      <EuiSpacer />

      <EuiTitle size="s"><h2>Nodes ({nodes.length})</h2></EuiTitle>
      <EuiSpacer size="s" />
      <EuiBasicTable items={nodes as Node[]} columns={nodeColumns as any} />
    </EuiPageTemplate.Section>
  );
}
