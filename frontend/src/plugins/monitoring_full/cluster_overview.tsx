// frontend/src/plugins/monitoring_full/cluster_overview.tsx
import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  EuiBadge,
  EuiBasicTable,
  EuiEmptyPrompt,
  EuiLoadingSpinner,
  EuiPageTemplate,
  EuiSpacer,
  EuiTitle,
} from '@elastic/eui';
import { listClusters } from './service';
import { useChrome } from '../../services/chrome';

const healthColor: Record<string, 'success' | 'warning' | 'danger' | 'default'> = {
  green: 'success',
  yellow: 'warning',
  red: 'danger',
};

export default function ClusterOverviewPage() {
  const { setBreadcrumbs } = useChrome();
  useEffect(() => {
    setBreadcrumbs([{ text: 'Monitoring' }]);
  }, [setBreadcrumbs]);

  const { data, isLoading } = useQuery({ queryKey: ['monitoring-clusters'], queryFn: listClusters });
  const clusters = data?.clusters ?? [];

  const columns = [
    { field: 'name', name: 'Cluster Name', width: '40%' },
    {
      field: 'status',
      name: 'Health',
      render: (s: string) => <EuiBadge color={healthColor[s] ?? 'default'}>{s}</EuiBadge>,
    },
    { field: 'node_count', name: 'Nodes' },
    { field: 'version', name: 'Version' },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Monitoring — Clusters</h1></EuiTitle>
      <EuiSpacer />
      {isLoading ? (
        <EuiLoadingSpinner size="xl" />
      ) : clusters.length === 0 ? (
        <EuiEmptyPrompt
          iconType="monitoringApp"
          title={<h2>No clusters found</h2>}
          body={<p>No monitoring data available. Ensure monitoring is enabled.</p>}
        />
      ) : (
        <EuiBasicTable items={clusters} columns={columns as any} rowHeader="name" />
      )}
    </EuiPageTemplate.Section>
  );
}
