// frontend/src/plugins/triggers_actions_ui/rules_list.tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiBasicTable,
  EuiButton,
  EuiConfirmModal,
  EuiEmptyPrompt,
  EuiFlexGroup,
  EuiFlexItem,
  EuiHealth,
  EuiLoadingSpinner,
  EuiSpacer,
  EuiTitle,
  EuiBadge,
  EuiToolTip,
} from '@elastic/eui';
import { listRules, deleteRule, runRuleNow, updateRule, type Rule } from '../alerts/service';
import { useToasts } from '../../services/notifications';

export function RulesList() {
  const navigate = useNavigate();
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data: rules = [], isLoading } = useQuery({
    queryKey: ['rules'],
    queryFn: listRules,
    refetchInterval: 15000,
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
      toasts.addSuccess(`${updated.name}: executed`);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Run failed' }),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, rule }: { id: string; rule: Partial<Rule> }) => updateRule(id, rule),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['rules'] }),
    onError: (err: Error) => toasts.addError(err, { title: 'Toggle failed' }),
  });

  const columns = [
    {
      field: 'name',
      name: 'Rule name',
      render: (name: string, item: Rule) => (
        <a onClick={() => navigate(`/app/alerts/edit/${item.id}`)} style={{ cursor: 'pointer' }}>{name}</a>
      ),
    },
    {
      field: 'enabled',
      name: 'Enabled',
      render: (e: boolean, item: Rule) => (
        <EuiBadge
          color={e ? 'success' : 'default'}
          onClick={() => toggleMutation.mutate({ id: item.id, rule: { ...item, enabled: !e } })}
          style={{ cursor: 'pointer' }}
        >
          {e ? 'On' : 'Off'}
        </EuiBadge>
      ),
      width: '80px',
    },
    {
      field: 'lastStatus',
      name: 'Last status',
      render: (s: string) => {
        const color = s === 'firing' ? 'danger' : s === 'error' ? 'warning' : s === 'ok' ? 'success' : 'subdued';
        return <EuiHealth color={color}>{s || 'never run'}</EuiHealth>;
      },
      width: '120px',
    },
    {
      field: 'lastRunAt',
      name: 'Last run',
      render: (t: string) => t ? new Date(t).toLocaleString() : '-',
      width: '160px',
    },
    {
      field: 'scheduleSeconds',
      name: 'Interval',
      render: (s: number) => `${s}s`,
      width: '80px',
    },
    {
      field: 'lastHitCount',
      name: 'Hits',
      render: (n: number) => n ?? '-',
      width: '70px',
    },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Run now',
          description: 'Execute rule immediately',
          icon: 'play',
          type: 'icon' as const,
          onClick: (item: Rule) => runNowMutation.mutate(item.id),
        },
        {
          name: 'Edit',
          description: 'Edit rule',
          icon: 'pencil',
          type: 'icon' as const,
          onClick: (item: Rule) => navigate(`/app/alerts/edit/${item.id}`),
        },
        {
          name: 'Delete',
          description: 'Delete rule',
          icon: 'trash',
          color: 'danger' as const,
          type: 'icon' as const,
          onClick: (item: Rule) => setDeleteId(item.id),
        },
      ],
    },
  ];

  if (isLoading) return <EuiLoadingSpinner size="xl" />;

  return (
    <>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem><EuiTitle size="s"><h2>Rules</h2></EuiTitle></EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton iconType="plus" size="s" onClick={() => navigate('/app/alerts/edit/new')}>
            Create rule
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer size="m" />
      {rules.length === 0 ? (
        <EuiEmptyPrompt
          iconType="bell"
          title={<h3>No rules</h3>}
          body={<p>Create alerting rules to monitor your data.</p>}
          actions={<EuiButton size="s" onClick={() => navigate('/app/alerts/edit/new')}>Create rule</EuiButton>}
        />
      ) : (
        <EuiBasicTable items={rules} columns={columns as any} rowHeader="name" />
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
    </>
  );
}
