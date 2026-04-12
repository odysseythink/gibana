import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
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
import { listSLOs, deleteSLO, SLO } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

const STATUS_COLOR: Record<string, string> = {
  healthy: 'success',
  degrading: 'warning',
  violated: 'danger',
  no_data: 'subdued',
};

export default function SLOListPage() {
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Observability', href: '/app/observability' },
      { text: 'SLOs' },
    ]);
  }, [setBreadcrumbs]);

  const { data: slos = [], isLoading } = useQuery({
    queryKey: ['slos'],
    queryFn: listSLOs,
    refetchInterval: 30000,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteSLO,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['slos'] });
      toasts.addSuccess('SLO deleted');
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Delete failed' }),
  });

  const columns = [
    {
      field: 'name',
      name: 'Name',
      render: (name: string, item: SLO) => (
        <a onClick={() => navigate(`/app/observability/slos/${item.id}/edit`)} style={{ cursor: 'pointer' }}>
          {name}
        </a>
      ),
    },
    {
      field: 'indicatorType',
      name: 'Indicator',
      width: '120px',
      render: (t: string) => <EuiBadge color="hollow">{t}</EuiBadge>,
    },
    {
      field: 'target',
      name: 'Target',
      width: '100px',
      render: (v: number) => `${(v * 100).toFixed(2)}%`,
    },
    {
      field: 'sliValue',
      name: 'Current SLI',
      width: '120px',
      render: (v?: number) => v !== undefined ? `${(v * 100).toFixed(2)}%` : '—',
    },
    {
      field: 'burnRate',
      name: 'Burn Rate',
      width: '110px',
      render: (v?: number) => {
        if (v === undefined) return '—';
        const color = v > 2 ? 'danger' : v > 1 ? 'warning' : 'success';
        return <EuiBadge color={color}>{v.toFixed(2)}x</EuiBadge>;
      },
    },
    {
      field: 'status',
      name: 'Status',
      width: '120px',
      render: (s?: string) => {
        const label = s ?? 'no_data';
        return <EuiHealth color={STATUS_COLOR[label] ?? 'subdued'}>{label.replace('_', ' ')}</EuiHealth>;
      },
    },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Edit',
          description: 'Edit SLO',
          icon: 'pencil',
          type: 'icon' as const,
          onClick: (item: SLO) => navigate(`/app/observability/slos/${item.id}/edit`),
        },
        {
          name: 'Delete',
          description: 'Delete SLO',
          icon: 'trash',
          color: 'danger' as const,
          type: 'icon' as const,
          onClick: (item: SLO) => deleteMutation.mutate(item.id),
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
        <EuiFlexItem><EuiTitle><h1>Service Level Objectives</h1></EuiTitle></EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill iconType="plus" onClick={() => navigate('/app/observability/slos/create')}>
            Create SLO
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      {slos.length === 0 ? (
        <EuiEmptyPrompt
          iconType="visGoal"
          title={<h2>No SLOs defined</h2>}
          body={<p>Create a Service Level Objective to track your reliability targets.</p>}
          actions={<EuiButton fill onClick={() => navigate('/app/observability/slos/create')}>Create SLO</EuiButton>}
        />
      ) : (
        <EuiBasicTable items={slos} columns={columns as any} />
      )}
    </EuiPageTemplate.Section>
  );
}
