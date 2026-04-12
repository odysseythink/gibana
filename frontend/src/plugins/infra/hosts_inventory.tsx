import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiBasicTable,
  EuiSpacer,
  EuiLoadingSpinner,
  EuiEmptyPrompt,
  EuiProgress,
  EuiText,
  EuiFlexGroup,
  EuiFlexItem,
} from '@elastic/eui';
import { listHosts, Host } from './service';
import { useChrome } from '../../services/chrome';

function MetricBar({ value, max = 100, color }: { value: number; max?: number; color: string }) {
  const pct = Math.min(Math.max(value, 0), max);
  return (
    <EuiFlexGroup gutterSize="xs" alignItems="center">
      <EuiFlexItem>
        <EuiProgress value={pct} max={max} color={color as any} size="s" />
      </EuiFlexItem>
      <EuiFlexItem grow={false}>
        <EuiText size="xs" color="subdued">{pct.toFixed(1)}%</EuiText>
      </EuiFlexItem>
    </EuiFlexGroup>
  );
}

export default function HostsInventoryPage() {
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([{ text: 'Infrastructure', href: '/app/metrics' }, { text: 'Hosts' }]);
  }, [setBreadcrumbs]);

  const { data: hosts = [], isLoading, isError } = useQuery({
    queryKey: ['infra', 'hosts'],
    queryFn: listHosts,
    refetchInterval: 30000,
  });

  const columns = [
    {
      field: 'name',
      name: 'Host',
      render: (name: string, item: Host) => (
        <a onClick={() => navigate(`/app/metrics/hosts/${encodeURIComponent(item.id)}`)} style={{ cursor: 'pointer' }}>
          {name}
        </a>
      ),
    },
    { field: 'ip', name: 'IP', width: '140px', render: (ip?: string) => ip || '-' },
    { field: 'os', name: 'OS', width: '130px', render: (os?: string) => os || '-' },
    {
      field: 'cpuPercent',
      name: 'CPU',
      width: '160px',
      render: (v: number) => {
        const color = v > 80 ? 'danger' : v > 60 ? 'warning' : 'success';
        return <MetricBar value={v} color={color} />;
      },
    },
    {
      field: 'memPercent',
      name: 'Memory',
      width: '160px',
      render: (v: number) => {
        const color = v > 85 ? 'danger' : v > 70 ? 'warning' : 'success';
        return <MetricBar value={v} color={color} />;
      },
    },
    {
      field: 'diskPercent',
      name: 'Disk',
      width: '160px',
      render: (v: number) => {
        const color = v > 90 ? 'danger' : v > 75 ? 'warning' : 'success';
        return <MetricBar value={v} color={color} />;
      },
    },
    {
      field: 'lastSeen',
      name: 'Last Seen',
      width: '160px',
      render: (t?: string) => t ? new Date(t).toLocaleTimeString() : '-',
    },
  ];

  if (isLoading) {
    return <EuiPageTemplate.Section><EuiLoadingSpinner size="xl" /></EuiPageTemplate.Section>;
  }

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Infrastructure — Hosts</h1></EuiTitle>
      <EuiSpacer />
      {isError || hosts.length === 0 ? (
        <EuiEmptyPrompt
          iconType="monitoringApp"
          title={<h2>No hosts found</h2>}
          body={<p>Deploy Metricbeat to start collecting host metrics.</p>}
        />
      ) : (
        <EuiBasicTable items={hosts} columns={columns as any} />
      )}
    </EuiPageTemplate.Section>
  );
}
