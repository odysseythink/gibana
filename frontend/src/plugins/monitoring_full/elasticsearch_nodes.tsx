// frontend/src/plugins/monitoring_full/elasticsearch_nodes.tsx
import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  EuiBasicTable,
  EuiLoadingSpinner,
  EuiPageTemplate,
  EuiSpacer,
  EuiTitle,
} from '@elastic/eui';
import { listESNodes } from './service';
import { useChrome } from '../../services/chrome';

export default function ElasticsearchNodesPage() {
  const { setBreadcrumbs } = useChrome();
  useEffect(() => {
    setBreadcrumbs([
      { text: 'Monitoring', href: '/app/monitoring' },
      { text: 'Elasticsearch Nodes' },
    ]);
  }, [setBreadcrumbs]);

  const { data, isLoading } = useQuery({
    queryKey: ['monitoring-es-nodes'],
    queryFn: () => listESNodes('_local'),
  });
  const nodes = data?.nodes ?? [];

  const columns = [
    { field: 'name', name: 'Node Name' },
    {
      field: 'heap_used_percent',
      name: 'JVM Heap Used',
      render: (v: number) => v != null ? `${v}%` : '-',
    },
    {
      field: 'cpu_percent',
      name: 'CPU',
      render: (v: number) => v != null ? `${v}%` : '-',
    },
    {
      field: 'disk_available_bytes',
      name: 'Disk Free',
      render: (v: number) => v != null ? `${(v / 1073741824).toFixed(1)} GB` : '-',
    },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Elasticsearch Nodes</h1></EuiTitle>
      <EuiSpacer />
      {isLoading ? (
        <EuiLoadingSpinner size="xl" />
      ) : (
        <EuiBasicTable items={nodes} columns={columns as any} rowHeader="name" />
      )}
    </EuiPageTemplate.Section>
  );
}
