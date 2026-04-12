import React, { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiLoadingSpinner,
  EuiBasicTable,
  EuiHealth,
  EuiBadge,
  EuiText,
  EuiEmptyPrompt,
} from '@elastic/eui';
import { listResults, CheckResult } from './service';
import { useChrome } from '../../services/chrome';

export default function MonitorDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Synthetics', href: '/app/synthetics' },
      { text: 'Monitor Detail' },
    ]);
  }, [setBreadcrumbs]);

  const { data: results = [], isLoading } = useQuery({
    queryKey: ['synthetics', 'results', id],
    queryFn: () => listResults(id),
    refetchInterval: 30000,
  });

  const columns = [
    {
      field: 'timestamp',
      name: 'Time',
      width: '180px',
      render: (t: string) => new Date(t).toLocaleString(),
    },
    {
      field: 'status',
      name: 'Status',
      width: '110px',
      render: (s: string) => (
        <EuiHealth color={s === 'up' ? 'success' : 'danger'}>{s}</EuiHealth>
      ),
    },
    {
      field: 'durationMs',
      name: 'Duration',
      width: '110px',
      render: (ms: number) => `${ms} ms`,
    },
    {
      field: 'error',
      name: 'Error',
      render: (e?: string) => e ? (
        <EuiText size="xs" color="danger"><span>{e}</span></EuiText>
      ) : '-',
    },
    {
      field: 'screenshot',
      name: 'Screenshot',
      width: '110px',
      render: (s?: string) =>
        s ? (
          <img
            src={`data:image/png;base64,${s}`}
            alt="screenshot"
            style={{ maxWidth: 100, maxHeight: 60, borderRadius: 4 }}
          />
        ) : '-',
    },
  ];

  if (isLoading) {
    return <EuiPageTemplate.Section><EuiLoadingSpinner size="xl" /></EuiPageTemplate.Section>;
  }

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Monitor Results</h1></EuiTitle>
      <EuiText color="subdued" size="s"><code>{id}</code></EuiText>
      <EuiSpacer />
      {results.length === 0 ? (
        <EuiEmptyPrompt
          iconType="uptimeApp"
          title={<h2>No results yet</h2>}
          body={<p>Results will appear here after the monitor runs for the first time.</p>}
        />
      ) : (
        <EuiBasicTable items={results} columns={columns as any} />
      )}
    </EuiPageTemplate.Section>
  );
}
