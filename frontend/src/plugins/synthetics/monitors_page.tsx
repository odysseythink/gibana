import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiButton,
  EuiBasicTable,
  EuiSpacer,
  EuiLoadingSpinner,
  EuiEmptyPrompt,
  EuiBadge,
  EuiHealth,
  EuiFlexGroup,
  EuiFlexItem,
} from '@elastic/eui';
import { listMonitors, Monitor } from './service';
import { useChrome } from '../../services/chrome';

export default function MonitorsPage() {
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([{ text: 'Synthetics', href: '/app/synthetics' }, { text: 'Monitors' }]);
  }, [setBreadcrumbs]);

  const { data: monitors = [], isLoading } = useQuery({
    queryKey: ['synthetics', 'monitors'],
    queryFn: listMonitors,
    refetchInterval: 15000,
  });

  const columns = [
    {
      field: 'name',
      name: 'Name',
      render: (name: string, item: Monitor) => (
        <a onClick={() => navigate(`/app/synthetics/${item.id}`)} style={{ cursor: 'pointer' }}>
          {name}
        </a>
      ),
    },
    {
      field: 'type',
      name: 'Type',
      width: '100px',
      render: (t: string) => <EuiBadge color="hollow">{t.toUpperCase()}</EuiBadge>,
    },
    {
      field: 'enabled',
      name: 'Status',
      width: '90px',
      render: (e: boolean) => <EuiBadge color={e ? 'success' : 'default'}>{e ? 'active' : 'paused'}</EuiBadge>,
    },
    {
      field: 'lastStatus',
      name: 'Last Check',
      width: '120px',
      render: (s?: string) => {
        const color = s === 'up' ? 'success' : s === 'down' ? 'danger' : 'subdued';
        return <EuiHealth color={color}>{s || 'pending'}</EuiHealth>;
      },
    },
    {
      field: 'uptimePercent',
      name: 'Uptime',
      width: '90px',
      render: (v: number) => {
        const color = v >= 99.9 ? 'success' : v >= 99 ? 'warning' : 'danger';
        return <EuiBadge color={color}>{v.toFixed(2)}%</EuiBadge>;
      },
    },
    {
      field: 'lastCheckAt',
      name: 'Checked At',
      width: '160px',
      render: (t?: string) => t ? new Date(t).toLocaleTimeString() : '-',
    },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Edit',
          description: 'Edit monitor',
          icon: 'pencil',
          type: 'icon' as const,
          onClick: (item: Monitor) => navigate(`/app/synthetics/${item.id}/edit`),
        },
        {
          name: 'Details',
          description: 'View results',
          icon: 'inspect',
          type: 'icon' as const,
          onClick: (item: Monitor) => navigate(`/app/synthetics/${item.id}`),
        },
      ],
    },
  ];

  if (isLoading) {
    return <EuiPageTemplate.Section><EuiLoadingSpinner size="xl" /></EuiPageTemplate.Section>;
  }

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem><EuiTitle><h1>Synthetics — Monitors</h1></EuiTitle></EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill iconType="plus" onClick={() => navigate('/app/synthetics/create')}>
            Create monitor
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      {monitors.length === 0 ? (
        <EuiEmptyPrompt
          iconType="uptimeApp"
          title={<h2>No monitors configured</h2>}
          body={<p>Create HTTP, TCP, or browser monitors to track your endpoints.</p>}
          actions={<EuiButton fill onClick={() => navigate('/app/synthetics/create')}>Create monitor</EuiButton>}
        />
      ) : (
        <EuiBasicTable items={monitors} columns={columns as any} />
      )}
    </EuiPageTemplate.Section>
  );
}
