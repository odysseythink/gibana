import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiBasicTable,
  EuiSpacer,
  EuiLoadingSpinner,
  EuiEmptyPrompt,
  EuiHealth,
  EuiBadge,
} from '@elastic/eui';
import { listAgents, FleetAgent } from './api';
import { useChrome } from '../../services/chrome';

function statusColor(status: string): string {
  switch (status) {
    case 'online': return 'success';
    case 'offline': return 'default';
    case 'updating': return 'warning';
    case 'error': return 'danger';
    default: return 'subdued';
  }
}

export default function AgentsPage() {
  const { setBreadcrumbs } = useChrome();

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Fleet', href: '/app/fleet' },
      { text: 'Agents' },
    ]);
  }, [setBreadcrumbs]);

  const { data: agents = [], isLoading } = useQuery({
    queryKey: ['fleet', 'agents'],
    queryFn: listAgents,
    refetchInterval: 30000,
  });

  const columns = [
    { field: 'id', name: 'Agent ID', sortable: true, render: (id: string) => id.slice(0, 8) + '…' },
    {
      field: 'status',
      name: 'Status',
      render: (status: string) => (
        <EuiHealth color={statusColor(status)}>{status}</EuiHealth>
      ),
      width: '120px',
    },
    {
      field: 'policy_id',
      name: 'Policy',
      render: (id?: string) => id ? <EuiBadge color="hollow">{id.slice(0, 8)}</EuiBadge> : '-',
      width: '160px',
    },
    { field: 'version', name: 'Version', render: (v?: string) => v || '-', width: '100px' },
    {
      field: 'last_checkin',
      name: 'Last Check-in',
      render: (ts?: string) => ts ? new Date(ts).toLocaleString() : 'Never',
      width: '180px',
    },
    {
      field: 'enrolled_at',
      name: 'Enrolled',
      render: (ts?: string) => ts ? new Date(ts).toLocaleString() : '-',
      width: '180px',
    },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Agents</h1></EuiTitle>
      <EuiSpacer />
      {isLoading ? (
        <EuiLoadingSpinner size="xl" />
      ) : agents.length === 0 ? (
        <EuiEmptyPrompt
          iconType="fleetApp"
          title={<h2>No agents enrolled</h2>}
          body={<p>Enroll Elastic Agents to start collecting data. Use the enrollment tokens from the Enrollment Tokens page.</p>}
        />
      ) : (
        <EuiBasicTable
          items={agents}
          columns={columns as any}
          rowHeader="id"
        />
      )}
    </EuiPageTemplate.Section>
  );
}
