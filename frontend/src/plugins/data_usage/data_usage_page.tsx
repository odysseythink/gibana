// frontend/src/plugins/data_usage/data_usage_page.tsx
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
import { http } from '../../services/http';
import { useChrome } from '../../services/chrome';

interface IndexStats {
  index: string;
  primary_size_bytes: number;
  total_size_bytes: number;
  doc_count: number;
}

async function fetchIndexStats(): Promise<IndexStats[]> {
  const res = await http.fetch<any>('/api/console/proxy?path=_cat%2Findices%3Fformat%3Djson%26bytes%3Db%26h%3Dindex%2Cpri.store.size%2Cstore.size%2Cdocs.count&method=GET', {
    method: 'POST',
    body: {},
  });
  if (Array.isArray(res)) {
    return res.map((r: any) => ({
      index: r.index ?? '',
      primary_size_bytes: parseInt(r['pri.store.size'] ?? '0', 10) || 0,
      total_size_bytes: parseInt(r['store.size'] ?? '0', 10) || 0,
      doc_count: parseInt(r['docs.count'] ?? '0', 10) || 0,
    }));
  }
  return [];
}

function formatBytes(bytes: number): string {
  if (bytes >= 1073741824) return `${(bytes / 1073741824).toFixed(2)} GB`;
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${bytes} B`;
}

export default function DataUsagePage() {
  const { setBreadcrumbs } = useChrome();
  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Data Usage' },
    ]);
  }, [setBreadcrumbs]);

  const { data: indices = [], isLoading } = useQuery({
    queryKey: ['data-usage'],
    queryFn: fetchIndexStats,
  });

  const columns = [
    { field: 'index', name: 'Index', sortable: true },
    {
      field: 'primary_size_bytes',
      name: 'Primary Size',
      sortable: true,
      render: (v: number) => formatBytes(v),
    },
    {
      field: 'total_size_bytes',
      name: 'Total Size',
      sortable: true,
      render: (v: number) => formatBytes(v),
    },
    {
      field: 'doc_count',
      name: 'Documents',
      sortable: true,
      render: (v: number) => v.toLocaleString(),
    },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Data Usage</h1></EuiTitle>
      <EuiSpacer />
      {isLoading ? (
        <EuiLoadingSpinner size="xl" />
      ) : indices.length === 0 ? (
        <EuiEmptyPrompt
          iconType="indexOpen"
          title={<h2>No index data available</h2>}
          body={<p>No indices found or access denied.</p>}
        />
      ) : (
        <EuiBasicTable
          items={indices.slice(0, 100)}
          columns={columns as any}
          rowHeader="index"
          sorting={{ sort: { field: 'total_size_bytes', direction: 'desc' } }}
        />
      )}
    </EuiPageTemplate.Section>
  );
}
