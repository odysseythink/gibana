// frontend/src/plugins/security_solution/rules_page.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiButton,
  EuiBasicTable,
  EuiFlexGroup,
  EuiFlexItem,
  EuiSpacer,
  EuiBadge,
  EuiSwitch,
  EuiEmptyPrompt,
  EuiLoadingSpinner,
  EuiConfirmModal,
  EuiText,
} from '@elastic/eui';
import { listRules, deleteRule, enableRule, disableRule, DetectionRule, Severity } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

const SEVERITY_COLOR: Record<Severity, string> = {
  low: 'default',
  medium: 'warning',
  high: 'danger',
  critical: 'danger',
};

export default function RulesPage() {
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setBreadcrumbs([{ text: 'Security' }, { text: 'Detection Rules' }]);
  }, [setBreadcrumbs]);

  const { data: rules = [], isLoading } = useQuery({
    queryKey: ['siem-rules'],
    queryFn: listRules,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteRule,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['siem-rules'] });
      toasts.addSuccess('Rule deleted');
      setDeleteId(null);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Delete failed' }),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      enabled ? enableRule(id) : disableRule(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['siem-rules'] });
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Toggle failed' }),
  });

  const columns = [
    {
      field: 'name',
      name: 'Rule Name',
      render: (name: string, item: DetectionRule) => (
        <a
          onClick={() => navigate(`/app/security/rules/${item.id}/edit`)}
          style={{ cursor: 'pointer' }}
        >
          {name}
        </a>
      ),
    },
    {
      field: 'severity',
      name: 'Severity',
      render: (s: Severity) => <EuiBadge color={SEVERITY_COLOR[s]}>{s}</EuiBadge>,
      width: '110px',
    },
    {
      field: 'risk_score',
      name: 'Risk Score',
      width: '100px',
    },
    {
      field: 'type',
      name: 'Type',
      width: '90px',
      render: (t: string) => <EuiBadge color="hollow">{t}</EuiBadge>,
    },
    {
      field: 'interval',
      name: 'Interval',
      width: '90px',
      render: (i: string) => i || '5m',
    },
    {
      field: 'last_run_at',
      name: 'Last Run',
      width: '180px',
      render: (t: string) => (t ? new Date(t).toLocaleString() : 'Never'),
    },
    {
      field: 'last_run_status',
      name: 'Last Status',
      width: '120px',
      render: (s: string) =>
        s ? (
          <EuiBadge color={s === 'succeeded' ? 'success' : 'danger'}>{s}</EuiBadge>
        ) : (
          '-'
        ),
    },
    {
      field: 'enabled',
      name: 'Enabled',
      width: '90px',
      render: (enabled: boolean, item: DetectionRule) => (
        <EuiSwitch
          label=""
          checked={enabled}
          onChange={(e) => toggleMutation.mutate({ id: item.id, enabled: e.target.checked })}
          compressed
        />
      ),
    },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Edit',
          description: 'Edit rule',
          icon: 'pencil',
          type: 'icon' as const,
          onClick: (item: DetectionRule) => navigate(`/app/security/rules/${item.id}/edit`),
        },
        {
          name: 'Delete',
          description: 'Delete rule',
          icon: 'trash',
          color: 'danger' as const,
          type: 'icon' as const,
          onClick: (item: DetectionRule) => setDeleteId(item.id),
        },
      ],
    },
  ];

  if (isLoading) {
    return (
      <EuiPageTemplate.Section>
        <EuiLoadingSpinner size="xl" />
      </EuiPageTemplate.Section>
    );
  }

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle><h1>Detection Rules</h1></EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill iconType="plus" onClick={() => navigate('/app/security/rules/create')}>
            Create rule
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />

      {rules.length === 0 ? (
        <EuiEmptyPrompt
          iconType="securityApp"
          title={<h2>No detection rules</h2>}
          body={<EuiText><p>Create a rule to start detecting threats automatically.</p></EuiText>}
          actions={
            <EuiButton fill onClick={() => navigate('/app/security/rules/create')}>
              Create rule
            </EuiButton>
          }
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
          <EuiText size="s">
            <p>This detection rule will be permanently deleted.</p>
          </EuiText>
        </EuiConfirmModal>
      )}
    </EuiPageTemplate.Section>
  );
}
