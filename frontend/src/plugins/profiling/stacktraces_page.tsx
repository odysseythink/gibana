import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiBasicTable,
  EuiLoadingSpinner,
  EuiEmptyPrompt,
  EuiButton,
  EuiBadge,
  EuiText,
} from '@elastic/eui';
import { listStackTraces, StackTrace } from './service';
import { useChrome } from '../../services/chrome';

export default function StackTracesPage() {
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([{ text: 'Profiling', href: '/app/profiling' }, { text: 'Stack Traces' }]);
  }, [setBreadcrumbs]);

  const { data: traces = [], isLoading } = useQuery({
    queryKey: ['profiling', 'stacktraces'],
    queryFn: listStackTraces,
    refetchInterval: 60000,
  });

  const columns = [
    {
      field: 'id',
      name: 'Trace ID',
      width: '200px',
      render: (id: string) => <code style={{ fontSize: 11 }}>{id.slice(0, 20)}...</code>,
    },
    {
      field: 'samples',
      name: 'Samples',
      width: '100px',
      render: (v: number) => <EuiBadge color="primary">{v}</EuiBadge>,
    },
    {
      field: 'pct',
      name: '% Total',
      width: '90px',
      render: (v: number) => `${(v * 100).toFixed(2)}%`,
    },
    {
      field: 'threadName',
      name: 'Thread',
      width: '160px',
      render: (t?: string) => t || '-',
    },
    {
      field: 'frames',
      name: 'Top Frame',
      render: (frames: string[]) =>
        frames.length > 0 ? (
          <EuiText size="xs"><code>{frames[0]}</code></EuiText>
        ) : (
          '-'
        ),
    },
  ];

  if (isLoading) {
    return <EuiPageTemplate.Section><EuiLoadingSpinner size="xl" /></EuiPageTemplate.Section>;
  }

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Profiling — Stack Traces</h1></EuiTitle>
      <EuiSpacer />
      {traces.length === 0 ? (
        <EuiEmptyPrompt
          iconType="watchesApp"
          title={<h2>No stack traces found</h2>}
          body={<p>Ingest profiling data into <code>profiling-*</code> indices to see stack traces here.</p>}
          actions={
            <EuiButton onClick={() => navigate('/app/profiling/flamegraphs')}>View Flamegraph Demo</EuiButton>
          }
        />
      ) : (
        <EuiBasicTable items={traces} columns={columns as any} />
      )}
    </EuiPageTemplate.Section>
  );
}
