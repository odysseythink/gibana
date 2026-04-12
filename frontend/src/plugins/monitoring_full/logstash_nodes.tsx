// frontend/src/plugins/monitoring_full/logstash_nodes.tsx
import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  EuiBasicTable,
  EuiEmptyPrompt,
  EuiLoadingSpinner,
  EuiPageTemplate,
  EuiSpacer,
  EuiTitle,
} from '@elastic/eui';
import { listLogstashNodes } from './service';
import { useChrome } from '../../services/chrome';

export default function LogstashNodesPage() {
  const { setBreadcrumbs } = useChrome();
  useEffect(() => {
    setBreadcrumbs([
      { text: 'Monitoring', href: '/app/monitoring' },
      { text: 'Logstash Nodes' },
    ]);
  }, [setBreadcrumbs]);

  const { data, isLoading } = useQuery({
    queryKey: ['monitoring-logstash'],
    queryFn: () => listLogstashNodes('_local'),
  });
  const nodes = data?.logstash ?? [];

  const columns = [
    { field: 'id', name: 'Pipeline ID' },
    {
      field: 'pipeline',
      name: 'Details',
      render: (p: any) => p ? JSON.stringify(p).slice(0, 60) + '...' : '-',
    },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Logstash Pipelines</h1></EuiTitle>
      <EuiSpacer />
      {isLoading ? (
        <EuiLoadingSpinner size="xl" />
      ) : nodes.length === 0 ? (
        <EuiEmptyPrompt
          iconType="logstashApp"
          title={<h2>No Logstash pipelines</h2>}
          body={<p>No Logstash pipeline data available.</p>}
        />
      ) : (
        <EuiBasicTable items={nodes} columns={columns as any} rowHeader="id" />
      )}
    </EuiPageTemplate.Section>
  );
}
