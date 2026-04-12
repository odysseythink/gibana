// frontend/src/plugins/uptime/MonitorsListPage.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiButton,
  EuiBasicTable,
  EuiEmptyPrompt,
  EuiSpacer,
  EuiFlexGroup,
  EuiFlexItem,
  EuiConfirmModal,
  EuiLoadingSpinner,
  EuiBadge,
  EuiHealth,
} from '@elastic/eui';
import { listMonitors, deleteMonitor, runMonitorNow, Monitor } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

export default function MonitorsListPage() {
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Observability', href: '/app/observability' },
      { text: 'Uptime' },
    ]);
  }, [setBreadcrumbs]);

  const { data: monitors = [], isLoading } = useQuery({
    queryKey: ['monitors'],
    queryFn: listMonitors,
    refetchInterval: 10000,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteMonitor,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['monitors'] });
      toasts.addSuccess('Monitor deleted');
      setDeleteId(null);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Delete failed' }),
  });

  const runMutation = useMutation({
    mutationFn: runMonitorNow,
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['monitors'] });
      const msg = `${updated.name}: ${updated.lastStatus} (${updated.lastLatencyMs}ms)`;
      if (updated.lastStatus === 'up') toasts.addSuccess(msg);
      else toasts.addWarning(msg);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Run failed' }),
  });

  const columns = [
    {
      field: 'name',
      name: 'Name',
      render: (name: string, item: Monitor) => (
        <a onClick={() => navigate(`/app/observability/uptime/${item.id}`)}>{name}</a>
      ),
    },
    {
      field: 'type',
      name: 'Type',
      render: (t: string) => <EuiBadge color="hollow">{t}</EuiBadge>,
      width: '80px',
    },
    {
      field: 'enabled',
      name: 'Enabled',
      render: (e: boolean) => <EuiBadge color={e ? 'success' : 'default'}>{e ? 'on' : 'off'}</EuiBadge>,
      width: '90px',
    },
    {
      field: 'lastStatus',
      name: 'Status',
      render: (s?: string) => {
        const color = s === 'up' ? 'success' : s === 'down' ? 'danger' : 'subdued';
        return <EuiHealth color={color}>{s || 'never run'}</EuiHealth>;
      },
      width: '130px',
    },
    {
      field: 'lastLatencyMs',
      name: 'Latency',
      render: (n?: number) => (n !== undefined && n >= 0 ? `${n}ms` : '-'),
      width: '100px',
    },
    {
      field: 'lastCheckAt',
      name: 'Last check',
      render: (t?: string) => t ? new Date(t).toLocaleTimeString() : '-',
      width: '130px',
    },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Run now',
          description: 'Trigger an immediate check',
          icon: 'play',
          type: 'icon' as const,
          onClick: (item: Monitor) => runMutation.mutate(item.id),
        },
        {
          name: 'Edit',
          description: 'Edit monitor',
          icon: 'pencil',
          type: 'icon' as const,
          onClick: (item: Monitor) => navigate(`/app/observability/uptime/edit/${item.id}`),
        },
        {
          name: 'Delete',
          description: 'Delete monitor',
          icon: 'trash',
          color: 'danger' as const,
          type: 'icon' as const,
          onClick: (item: Monitor) => setDeleteId(item.id),
        },
      ],
    },
  ];

  if (isLoading) return <EuiPageTemplate.Section><EuiLoadingSpinner size="xl" /></EuiPageTemplate.Section>;

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem><EuiTitle><h1>Uptime — Monitors</h1></EuiTitle></EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill iconType="plus" onClick={() => navigate('/app/observability/uptime/edit/new')}>
            Create monitor
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      {monitors.length === 0 ? (
        <EuiEmptyPrompt
          iconType="uptimeApp"
          title={<h2>No monitors yet</h2>}
          body={<p>Create a monitor to start checking HTTP endpoints or TCP ports on a schedule.</p>}
          actions={<EuiButton fill onClick={() => navigate('/app/observability/uptime/edit/new')}>Create monitor</EuiButton>}
        />
      ) : (
        <EuiBasicTable items={monitors} columns={columns as any} />
      )}
      {deleteId && (
        <EuiConfirmModal
          title="Delete monitor?"
          onCancel={() => setDeleteId(null)}
          onConfirm={() => deleteMutation.mutate(deleteId)}
          cancelButtonText="Cancel"
          confirmButtonText="Delete"
          buttonColor="danger"
        >
          <p>This will stop scheduled checks. Historical data in .uptime-data is retained.</p>
        </EuiConfirmModal>
      )}
    </EuiPageTemplate.Section>
  );
}
