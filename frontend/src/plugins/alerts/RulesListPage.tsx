// frontend/src/plugins/alerts/RulesListPage.tsx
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
import { listRules, deleteRule, runRuleNow, Rule } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

export default function RulesListPage() {
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Alerts' },
    ]);
  }, [setBreadcrumbs]);

  const { data: rules = [], isLoading } = useQuery({
    queryKey: ['rules'],
    queryFn: listRules,
    refetchInterval: 15000, // auto-refresh so users see scheduler updates
  });

  const deleteMutation = useMutation({
    mutationFn: deleteRule,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rules'] });
      toasts.addSuccess('Rule deleted');
      setDeleteId(null);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Delete failed' }),
  });

  const runNowMutation = useMutation({
    mutationFn: runRuleNow,
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['rules'] });
      if (updated.lastStatus === 'firing') {
        toasts.addWarning(`${updated.name} is firing (${updated.lastHitCount} hits)`);
      } else if (updated.lastStatus === 'error') {
        toasts.addError(new Error(updated.lastError || 'Unknown'), { title: 'Rule errored' });
      } else {
        toasts.addSuccess(`${updated.name}: ok (${updated.lastHitCount} hits)`);
      }
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Run failed' }),
  });

  const columns = [
    {
      field: 'name',
      name: 'Name',
      render: (name: string, item: Rule) => (
        <a onClick={() => navigate(`/app/alerts/edit/${item.id}`)}>{name}</a>
      ),
    },
    {
      field: 'enabled',
      name: 'Enabled',
      render: (e: boolean) => <EuiBadge color={e ? 'success' : 'default'}>{e ? 'on' : 'off'}</EuiBadge>,
      width: '100px',
    },
    {
      field: 'lastStatus',
      name: 'Status',
      render: (s: string) => {
        const color = s === 'firing' ? 'danger' : s === 'error' ? 'warning' : s === 'ok' ? 'success' : 'subdued';
        return <EuiHealth color={color}>{s || 'never run'}</EuiHealth>;
      },
      width: '120px',
    },
    {
      field: 'lastHitCount',
      name: 'Last hits',
      render: (n: number) => n ?? '-',
      width: '100px',
    },
    {
      field: 'lastRunAt',
      name: 'Last run',
      render: (t: string) => t ? new Date(t).toLocaleTimeString() : '-',
      width: '130px',
    },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Run now',
          description: 'Trigger rule immediately',
          icon: 'play',
          type: 'icon' as const,
          onClick: (item: Rule) => runNowMutation.mutate(item.id),
        },
        {
          name: 'Create case',
          description: 'Open an investigation case for this alert',
          icon: 'casesApp',
          type: 'icon' as const,
          available: (item: Rule) => item.lastStatus === 'firing',
          onClick: (item: Rule) => {
            const params = new URLSearchParams();
            params.set('title', `Alert: ${item.name}`);
            params.set('description', `Rule ${item.name} fired with ${item.lastHitCount ?? 0} hits (threshold ${item.comparator} ${item.threshold}).\n\nQuery: ${item.query || '(none)'}`);
            params.set('severity', 'high');
            params.set('tags', 'alert,' + item.id);
            navigate(`/app/cases/edit/new?${params}`);
          },
        },
        {
          name: 'Delete',
          description: 'Delete this rule',
          icon: 'trash',
          color: 'danger' as const,
          type: 'icon' as const,
          onClick: (item: Rule) => setDeleteId(item.id),
        },
      ],
    },
  ];

  if (isLoading) return <EuiPageTemplate.Section><EuiLoadingSpinner size="xl" /></EuiPageTemplate.Section>;

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem><EuiTitle><h1>Alerts — Rules</h1></EuiTitle></EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill iconType="plus" onClick={() => navigate('/app/alerts/edit/new')}>
            Create rule
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      {rules.length === 0 ? (
        <EuiEmptyPrompt
          iconType="bell"
          title={<h2>No rules yet</h2>}
          body={<p>Create a rule to start monitoring your data and receive webhook alerts.</p>}
          actions={<EuiButton fill onClick={() => navigate('/app/alerts/edit/new')}>Create rule</EuiButton>}
        />
      ) : (
        <EuiBasicTable items={rules} columns={columns as any} />
      )}
      {deleteId && (
        <EuiConfirmModal
          title="Delete rule?"
          onCancel={() => setDeleteId(null)}
          onConfirm={() => deleteMutation.mutate(deleteId)}
          cancelButtonText="Cancel"
          confirmButtonText="Delete"
          buttonColor="danger"
        >
          <p>This action cannot be undone.</p>
        </EuiConfirmModal>
      )}
    </EuiPageTemplate.Section>
  );
}
